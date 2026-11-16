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

interface LoginResponse {
  access_token: string;
}

describe('RoomsController (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let regularToken: string;
  const mockRoom = {
    room_id: 'R001',
    name: 'Grand Suite',
    capacity: 2,
    price_per_night: 3500,
    description: 'Scenic mountain view',
    image_url: 'http://example.com/grand.jpg',
    is_active: true,
  };
  const users: TestUser[] = [];
  const prisma = {
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    room: {
      create: jest.fn(),
      delete: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    users: { findUnique: jest.fn() },
  };

  beforeAll(async () => {
    const password = await bcrypt.hash('password123', 4);
    users.push(
      {
        user_id: 'U-ADMIN',
        name: 'Admin Boss',
        email: 'boss@hotel.com',
        password,
        role: user_type.Admin,
      },
      {
        user_id: 'U-REGULAR',
        name: 'Guest One',
        email: 'guest@hotel.com',
        password,
        role: user_type.Regular,
      }
    );
    prisma.users.findUnique.mockImplementation(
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
        if (!user) return Promise.resolve(null);
        if (omit?.password) {
          const withoutPassword: Partial<TestUser> = { ...user };
          delete withoutPassword.password;
          return Promise.resolve(withoutPassword);
        }
        return Promise.resolve(user);
      }
    );
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();
    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true })
    );
    await app.init();
    const adminLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'boss@hotel.com', password: 'password123' });
    adminToken = (adminLogin.body as LoginResponse).access_token;
    const regularLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'guest@hotel.com', password: 'password123' });
    regularToken = (regularLogin.body as LoginResponse).access_token;
  });

  afterAll(async () => {
    if (app) await app.close();
  });
  beforeEach(() => jest.clearAllMocks());

  it('requires authentication for room details by ID', async () => {
    await request(app.getHttpServer()).get('/rooms/R001').expect(403);
  });

  it('allows unauthenticated guests to list and search rooms', async () => {
    prisma.room.findMany.mockResolvedValue([mockRoom]);
    await request(app.getHttpServer())
      .get('/rooms')
      .expect(200)
      .expect(({ body }) => expect(body).toEqual([mockRoom]));

    await request(app.getHttpServer())
      .get('/rooms/search')
      .query({ name: 'Grand' })
      .expect(200)
      .expect(({ body }) => expect(body).toEqual([mockRoom]));
  });

  it('allows authenticated users to list and view rooms', async () => {
    prisma.room.findMany.mockResolvedValue([mockRoom]);
    prisma.room.findUnique.mockResolvedValue(mockRoom);
    await request(app.getHttpServer())
      .get('/rooms')
      .set('Authorization', `Bearer ${regularToken}`)
      .expect(200)
      .expect(({ body }) => expect(body).toEqual([mockRoom]));
    await request(app.getHttpServer())
      .get('/rooms/R001')
      .set('Authorization', `Bearer ${regularToken}`)
      .expect(200)
      .expect(({ body }) => expect(body).toEqual(mockRoom));
  });

  describe('Search & Filters on /rooms', () => {
    it('filters rooms by name, capacity, price, and availability date range', async () => {
      prisma.room.findMany.mockResolvedValue([mockRoom]);
      const res = await request(app.getHttpServer())
        .get('/rooms')
        .query({
          name: 'Grand',
          min_capacity: '2',
          max_capacity: '4',
          min_price: '2000',
          max_price: '5000',
          check_in_datetime: '2026-12-01T14:00:00.000Z',
          check_out_datetime: '2026-12-05T12:00:00.000Z',
        })
        .expect(200);

      expect(res.body).toEqual([mockRoom]);
      expect(prisma.room.findMany).toHaveBeenCalledWith({
        where: expect.objectContaining({
          is_active: true,
          name: { contains: 'Grand', mode: 'insensitive' },
          capacity: { gte: 2, lte: 4 },
          price_per_night: { gte: 2000, lte: 5000 },
          booking: expect.any(Object),
        }),
        orderBy: { capacity: 'asc' },
      });
    });

    it('returns empty array when no rooms match search', async () => {
      prisma.room.findMany.mockResolvedValue([]);
      const res = await request(app.getHttpServer())
        .get('/rooms/search')
        .query({ name: 'NonexistentRoom' })
        .expect(200);

      expect(res.body).toEqual([]);
    });

    it('returns 400 when check-out is before check-in', async () => {
      await request(app.getHttpServer())
        .get('/rooms')
        .query({
          check_in_datetime: '2026-12-05T12:00:00.000Z',
          check_out_datetime: '2026-12-01T14:00:00.000Z',
        })
        .expect(400);
    });

    it('returns 400 when only check-in date is provided', async () => {
      await request(app.getHttpServer())
        .get('/rooms')
        .query({
          check_in_datetime: '2026-12-01T14:00:00.000Z',
        })
        .expect(400);
    });

    it('returns 400 when only check-out date is provided', async () => {
      await request(app.getHttpServer())
        .get('/rooms')
        .query({
          check_out_datetime: '2026-12-05T12:00:00.000Z',
        })
        .expect(400);
    });

    it('returns 400 when min_capacity > max_capacity', async () => {
      await request(app.getHttpServer())
        .get('/rooms')
        .query({
          min_capacity: '10',
          max_capacity: '2',
        })
        .expect(400);
    });

    it('returns 400 when min_price > max_price', async () => {
      await request(app.getHttpServer())
        .get('/rooms')
        .query({
          min_price: '5000',
          max_price: '2000',
        })
        .expect(400);
    });

    it('returns 400 when min_capacity is below 1', async () => {
      await request(app.getHttpServer())
        .get('/rooms')
        .query({
          min_capacity: '0',
        })
        .expect(400);
    });

    it('returns 400 when date is not a valid ISO string', async () => {
      await request(app.getHttpServer())
        .get('/rooms')
        .query({
          check_in_datetime: 'not-a-date',
          check_out_datetime: 'also-not-a-date',
        })
        .expect(400);
    });
  });

  it('restricts room creation, update, and deletion to Admins', async () => {
    const payload = {
      name: 'Grand Suite',
      capacity: 2,
      price_per_night: 3500,
      description: 'Scenic mountain view',
      image_url: 'http://example.com/grand.jpg',
      is_active: true,
    };
    await request(app.getHttpServer())
      .post('/rooms')
      .set('Authorization', `Bearer ${regularToken}`)
      .send(payload)
      .expect(403);
    prisma.room.create.mockResolvedValue(mockRoom);
    await request(app.getHttpServer())
      .post('/rooms')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload)
      .expect(201)
      .expect(({ body }) => expect(body).toEqual(mockRoom));
    const updatedRoom = { ...mockRoom, name: 'Grand Deluxe Suite' };
    prisma.room.update.mockResolvedValue(updatedRoom);
    await request(app.getHttpServer())
      .patch('/rooms/R001')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Grand Deluxe Suite' })
      .expect(200)
      .expect(({ body }) => expect(body).toEqual(updatedRoom));
    prisma.room.delete.mockResolvedValue(mockRoom);
    await request(app.getHttpServer())
      .delete('/rooms/R001')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200)
      .expect(({ body }) => expect(body).toEqual(mockRoom));
  });

  it('returns 404 for missing rooms', async () => {
    prisma.room.findUnique.mockResolvedValue(null);
    prisma.room.update.mockRejectedValue({ code: 'P2025' });
    prisma.room.delete.mockRejectedValue({ code: 'P2025' });
    await request(app.getHttpServer())
      .get('/rooms/R999')
      .set('Authorization', `Bearer ${regularToken}`)
      .expect(404);
    await request(app.getHttpServer())
      .patch('/rooms/R999')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Nonexistent' })
      .expect(404);
    await request(app.getHttpServer())
      .delete('/rooms/R999')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(404);
  });
});
