import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { user_type } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from '../src/prisma/prisma.service';

process.env.JWT_SECRET = 'bookings-e2e-test-secret';
const { AppModule } =
  require('../src/app.module') as typeof import('../src/app.module');

describe('Bookings API (e2e)', () => {
  let app: INestApplication<App>;
  let regularToken: string;
  let adminToken: string;
  let passwordHash: string;
  const users: Array<Record<string, any>> = [];
  const bookings: Array<Record<string, any>> = [];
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

    mockPrisma.users.findUnique.mockImplementation(async ({ where, omit }) => {
      const user = users.find(
        (candidate) =>
          (where.user_id && candidate.user_id === where.user_id) ||
          (where.email && candidate.email === where.email)
      );
      if (!user) {
        return null;
      }
      if (omit?.password) {
        const { password: _password, ...userWithoutPassword } = user;
        return userWithoutPassword;
      }
      return user;
    });
    mockPrisma.booking.findMany.mockImplementation(async ({ where = {} }) =>
      bookings.filter(
        (booking) => !where.user_id || booking.user_id === where.user_id
      )
    );
    mockPrisma.booking.findUnique.mockImplementation(
      async ({ where }) =>
        bookings.find((booking) => booking.booking_id === where.booking_id) ??
        null
    );
    mockPrisma.booking.findFirst.mockImplementation(async ({ where }) => {
      if (typeof where.booking_id === 'string') {
        return (
          bookings.find(
            (booking) =>
              booking.booking_id === where.booking_id &&
              booking.user_id === where.user_id
          ) ?? null
        );
      }
      return (
        bookings.find((booking) => {
          if (where.room_id && booking.room_id !== where.room_id) return false;
          if (
            where.booking_id?.not &&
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
          if (
            where.check_out_datetime?.gt &&
            booking.check_out_datetime <= where.check_out_datetime.gt
          ) {
            return false;
          }
          return true;
        }) ?? null
      );
    });
    mockPrisma.booking.create.mockImplementation(async ({ data }) => {
      const booking = {
        booking_id: `B${String(bookings.length + 1).padStart(3, '0')}`,
        ...data,
        status: 'Pending',
        created_at: new Date(),
      };
      bookings.push(booking);
      return booking;
    });
    mockPrisma.booking.update.mockImplementation(async ({ where, data }) => {
      const booking = bookings.find(
        (candidate) => candidate.booking_id === where.booking_id
      );
      if (!booking) {
        throw { code: 'P2025' };
      }
      Object.assign(booking, data);
      return booking;
    });
    mockPrisma.booking.delete.mockImplementation(async ({ where }) => {
      const index = bookings.findIndex(
        (candidate) => candidate.booking_id === where.booking_id
      );
      if (index < 0) {
        throw { code: 'P2025' };
      }
      return bookings.splice(index, 1)[0];
    });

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

    regularToken = (
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'guest@hotel.test', password: 'password123' })
    ).body.access_token;
    adminToken = (
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'admin@hotel.test', password: 'password123' })
    ).body.access_token;
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  beforeEach(() => {
    bookings.length = 0;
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

    regularToken = regularResponse.body.access_token;
    adminToken = adminResponse.body.access_token;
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
    const bookingId = createdResponse.body.booking_id;
    expect(createdResponse.body.status).toBe('Pending');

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
