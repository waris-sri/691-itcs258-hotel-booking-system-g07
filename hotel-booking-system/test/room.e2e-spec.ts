import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { user_type } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from '../src/prisma/prisma.service';

process.env.JWT_SECRET = 'rooms-e2e-test-secret';
const { AppModule } =
  require('../src/app.module') as typeof import('../src/app.module');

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
  const users: Array<Record<string, unknown>> = [];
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
    prisma.users.findUnique.mockImplementation(async ({ where, omit }) => {
      const user = users.find(
        (candidate) =>
          (where.user_id && candidate.user_id === where.user_id) ||
          (where.email && candidate.email === where.email)
      );
      if (!user) return null;
      if (omit?.password) {
        const { password: _password, ...withoutPassword } = user;
        return withoutPassword;
      }
      return user;
    });
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prisma)
      .compile();
    app = moduleFixture.createNestApplication();
    await app.init();
    adminToken = (
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'boss@hotel.com', password: 'password123' })
    ).body.access_token;
    regularToken = (
      await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'guest@hotel.com', password: 'password123' })
    ).body.access_token;
  });

  afterAll(async () => {
    if (app) await app.close();
  });
  beforeEach(() => jest.clearAllMocks());

  it('requires authentication for rooms', async () => {
    await request(app.getHttpServer()).get('/rooms').expect(403);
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
