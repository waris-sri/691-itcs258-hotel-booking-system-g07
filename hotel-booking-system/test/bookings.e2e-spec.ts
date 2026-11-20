import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { user_type } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

interface TestUser {
  user_id: string;
  name: string;
  email: string;
  password?: string;
  role: user_type;
}

interface TestBooking {
  booking_id: string;
  room_id: string;
  user_id: string;
  check_in_datetime: Date;
  check_out_datetime: Date;
  status: string;
  created_at: Date;
  [key: string]: unknown;
}

interface TestNotification {
  event_id: string;
  event_type: string;
  message: string;
  booking_id: string | null;
  user_id: string | null;
  created_at: Date;
}

interface LoginResponse {
  access_token: string;
}

interface BookingResponse {
  booking_id: string;
  status: string;
}

describe('Bookings API (e2e)', () => {
  let app: INestApplication<App>;
  let regularToken: string;
  let adminToken: string;
  let passwordHash: string;
  const users: TestUser[] = [];
  const bookings: TestBooking[] = [];
  const notifications: TestNotification[] = [];
  const mockPrisma = {
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    users: {
      findUnique: jest.fn(),
    },
    booking: {
      create: jest.fn(),
      delete: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    notification_event: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeAll(async () => {
    passwordHash = await bcrypt.hash('password123', 4);
    users.push(
      {
        user_id: 'U-REGULAR',
        name: 'Guest One',
        email: 'guest@hotel.test',
        password: passwordHash,
        role: user_type.Regular,
      },
      {
        user_id: 'U-ADMIN',
        name: 'Admin One',
        email: 'admin@hotel.test',
        password: passwordHash,
        role: user_type.Admin,
      }
    );

    mockPrisma.users.findUnique.mockImplementation(
      ({
        where,
        omit,
      }: {
        where: { user_id?: string; email?: string };
        omit?: { password?: boolean };
      }) => {
        const user = users.find(
          (candidate) =>
            Boolean(where.user_id && candidate.user_id === where.user_id) ||
            Boolean(where.email && candidate.email === where.email)
        );
        if (!user) {
          return Promise.resolve(null);
        }
        if (omit?.password) {
          const withoutPassword: Partial<TestUser> = { ...user };
          delete withoutPassword.password;
          return Promise.resolve(withoutPassword);
        }
        return Promise.resolve(user);
      }
    );
    mockPrisma.booking.findMany.mockImplementation(
      ({ where = {} }: { where?: { user_id?: string } } = {}) =>
        Promise.resolve(
          bookings.filter(
            (booking) => !where.user_id || booking.user_id === where.user_id
          )
        )
    );
    mockPrisma.booking.findUnique.mockImplementation(
      ({ where }: { where: { booking_id: string } }) =>
        Promise.resolve(
          bookings.find((booking) => booking.booking_id === where.booking_id) ??
            null
        )
    );
    mockPrisma.booking.findFirst.mockImplementation(
      ({
        where,
      }: {
        where: {
          booking_id?: string | { not?: string };
          user_id?: string;
          room_id?: string;
          status?: { not?: string };
          check_in_datetime?: { lt?: Date };
          check_out_datetime?: { gt?: Date };
        };
      }) => {
        if (typeof where.booking_id === 'string') {
          return Promise.resolve(
            bookings.find(
              (booking) =>
                booking.booking_id === where.booking_id &&
                booking.user_id === where.user_id
            ) ?? null
          );
        }
        return Promise.resolve(
          bookings.find((booking) => {
            if (where.room_id && booking.room_id !== where.room_id) {
              return false;
            }
            if (
              typeof where.booking_id === 'object' &&
              where.booking_id !== null &&
              where.booking_id.not &&
              booking.booking_id === where.booking_id.not
            ) {
              return false;
            }
            if (where.status?.not && booking.status === where.status.not) {
              return false;
            }
            if (
              where.check_in_datetime?.lt &&
              booking.check_in_datetime >= where.check_in_datetime.lt
            ) {
              return false;
            }
            return !(
              where.check_out_datetime?.gt &&
              booking.check_out_datetime <= where.check_out_datetime.gt
            );
          }) ?? null
        );
      }
    );
    mockPrisma.booking.create.mockImplementation(
      ({
        data,
      }: {
        data: Omit<TestBooking, 'booking_id' | 'status' | 'created_at'>;
      }) => {
        const booking: TestBooking = {
          room_id: '',
          user_id: '',
          check_in_datetime: new Date(),
          check_out_datetime: new Date(),
          ...data,
          booking_id: `B${String(bookings.length + 1).padStart(3, '0')}`,
          status: 'Pending',
          created_at: new Date(),
        };
        bookings.push(booking);
        return Promise.resolve(booking);
      }
    );
    mockPrisma.booking.update.mockImplementation(
      ({
        where,
        data,
      }: {
        where: { booking_id: string };
        data: Partial<TestBooking>;
      }) => {
        const booking = bookings.find(
          (candidate) => candidate.booking_id === where.booking_id
        );
        if (!booking) {
          return Promise.reject(
            Object.assign(new Error('Record not found'), { code: 'P2025' })
          );
        }
        Object.assign(booking, data);
        return Promise.resolve(booking);
      }
    );
    mockPrisma.booking.delete.mockImplementation(
      ({ where }: { where: { booking_id: string } }) => {
        const index = bookings.findIndex(
          (candidate) => candidate.booking_id === where.booking_id
        );
        if (index < 0) {
          return Promise.reject(
            Object.assign(new Error('Record not found'), { code: 'P2025' })
          );
        }
        return Promise.resolve(bookings.splice(index, 1)[0]);
      }
    );

    mockPrisma.notification_event.create.mockImplementation(
      ({ data }: { data: any }) => {
        const item: TestNotification = {
          event_id: `N${String(notifications.length + 1).padStart(3, '0')}`,
          created_at: new Date(),
          ...data,
        };
        notifications.push(item);
        return Promise.resolve(item);
      }
    );
    mockPrisma.notification_event.findMany.mockImplementation(
      ({ where }: { where?: any } = {}) =>
        Promise.resolve(
          where?.user_id ?
            notifications.filter((n) => n.user_id === where.user_id)
          : [...notifications]
        )
    );

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true })
    );
    await app.init();

    const regularLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'guest@hotel.test', password: 'password123' });
    regularToken = (regularLogin.body as LoginResponse).access_token;
    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@hotel.test', password: 'password123' });
    adminToken = (adminLogin.body as LoginResponse).access_token;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  beforeEach(() => {
    bookings.length = 0;
    notifications.length = 0;
    jest.clearAllMocks();
  });

  it('logs in Regular and Admin users and returns real JWTs', async () => {
    const regularResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'guest@hotel.test', password: 'password123' })
      .expect(201);
    const adminResponse = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'admin@hotel.test', password: 'password123' })
      .expect(201);

    regularToken = (regularResponse.body as LoginResponse).access_token;
    adminToken = (adminResponse.body as LoginResponse).access_token;
    expect(regularToken).toEqual(expect.any(String));
    expect(adminToken).toEqual(expect.any(String));
  });

  it('enforces authentication and booking role restrictions', async () => {
    await request(app.getHttpServer()).get('/bookings').expect(403);
    await request(app.getHttpServer())
      .get('/bookings')
      .set('Authorization', `Bearer ${regularToken}`)
      .expect(403);
    await request(app.getHttpServer()).post('/bookings').send({}).expect(403);
  });

  it('completes the booking lifecycle with ownership-isolated lists', async () => {
    const headers = { Authorization: `Bearer ${regularToken}` };
    const payload = {
      room_id: 'R001',
      check_in_datetime: '2026-12-10T15:00:00.000Z',
      check_out_datetime: '2026-12-12T11:00:00.000Z',
    };

    const createdResponse = await request(app.getHttpServer())
      .post('/bookings')
      .set(headers)
      .send(payload)
      .expect(201);
    const bookingRes = createdResponse.body as BookingResponse;
    const bookingId = bookingRes.booking_id;
    expect(bookingRes.status).toBe('Pending');

    // Verify notification event recorded for creation (FR-30)
    expect(notifications).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          event_type: 'Created',
          booking_id: bookingId,
        }),
      ])
    );

    await request(app.getHttpServer())
      .post('/bookings')
      .set(headers)
      .send(payload)
      .expect(409);

    await request(app.getHttpServer())
      .get('/bookings/my-bookings')
      .set(headers)
      .expect(200)
      .expect(({ body }) => expect(body).toHaveLength(1));
    await request(app.getHttpServer())
      .get('/bookings/my-bookings')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200)
      .expect(({ body }) => expect(body).toHaveLength(0));
    await request(app.getHttpServer())
      .get('/bookings/my-bookings')
      .set(headers)
      .expect(200)
      .expect(({ body }) => expect(body).toHaveLength(1));

    await request(app.getHttpServer())
      .get(`/bookings/my-bookings/${bookingId}`)
      .set(headers)
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/bookings/${bookingId}`)
      .set(headers)
      .send({ check_in_datetime: '2026-12-09T15:00:00.000Z' })
      .expect(200);
    await request(app.getHttpServer())
      .patch(`/bookings/${bookingId}`)
      .set(headers)
      .send({ status: 'Cancelled' })
      .expect(200);

    // Verify notification event recorded for cancellation (FR-31)
    expect(notifications).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          event_type: 'Cancelled',
          booking_id: bookingId,
        }),
      ])
    );

    // Verify frontend can retrieve recorded notifications via API (FR-30, FR-31)
    const notifsResponse = await request(app.getHttpServer())
      .get('/notifications')
      .set(headers)
      .expect(200);
    expect(notifsResponse.body.length).toBeGreaterThanOrEqual(2);

    await request(app.getHttpServer())
      .patch(`/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'Approved' })
      .expect(200);
    await request(app.getHttpServer())
      .delete(`/bookings/${bookingId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });

  it('returns 503 for a database outage and continues serving requests', async () => {
    mockPrisma.booking.findMany.mockRejectedValueOnce({ code: 'P1001' });

    const response = await request(app.getHttpServer())
      .get('/bookings')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(503);

    expect(response.body).toMatchObject({
      statusCode: 503,
      message: 'Service is temporarily unavailable, please try again later.',
    });
    await request(app.getHttpServer())
      .get('/bookings')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);
  });
});
