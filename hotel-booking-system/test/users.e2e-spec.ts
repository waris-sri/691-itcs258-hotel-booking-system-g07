import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { user_type } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { App } from 'supertest/types';
import { PrismaService } from '../src/prisma/prisma.service';

process.env.JWT_SECRET = 'users-e2e-test-secret';
const { AppModule } =
  require('../src/app.module') as typeof import('../src/app.module');

describe('UsersController (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let regularToken: string;
  const users: Array<Record<string, unknown>> = [];
  const prisma = {
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    users: {
      create: jest.fn(),
      delete: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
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
        create_at: new Date(),
      },
      {
        user_id: 'U-REGULAR',
        name: 'Guest One',
        email: 'guest@hotel.com',
        password,
        role: user_type.Regular,
        create_at: new Date(),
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
    prisma.users.findMany.mockImplementation(async ({ where, omit } = {}) => {
      const matching =
        where?.role ? users.filter((user) => user.role === where.role) : users;
      return omit?.password ?
          matching.map(({ password: _password, ...user }) => user)
        : matching;
    });
    prisma.users.delete.mockImplementation(async ({ where }) => {
      const user = users.find(
        (candidate) => candidate.user_id === where.user_id
      );
      if (!user) throw { code: 'P2025' };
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

  it('redirects registration requests to auth', async () => {
    const response = await request(app.getHttpServer())
      .post('/users')
      .expect(307);
    expect(response.headers.location).toBe('/auth/register');
  });

  it('allows an Admin to list users and admins', async () => {
    const headers = { Authorization: `Bearer ${adminToken}` };
    await request(app.getHttpServer())
      .get('/users')
      .set(headers)
      .expect(200)
      .expect(({ body }) => expect(body).toHaveLength(2));
    await request(app.getHttpServer())
      .get('/users/admin')
      .set(headers)
      .expect(200)
      .expect(({ body }) =>
        expect(body).toEqual([expect.objectContaining({ user_id: 'U-ADMIN' })])
      );
  });

  it('rejects a Regular user from Admin-only user routes', async () => {
    await request(app.getHttpServer())
      .get('/users')
      .set('Authorization', `Bearer ${regularToken}`)
      .expect(403);
    await request(app.getHttpServer())
      .delete('/users/U-REGULAR')
      .set('Authorization', `Bearer ${regularToken}`)
      .expect(403);
  });

  it('allows an authenticated user to retrieve a user and redirects updates to auth', async () => {
    await request(app.getHttpServer())
      .get('/users/U-REGULAR')
      .set('Authorization', `Bearer ${regularToken}`)
      .expect(200)
      .expect(({ body }) =>
        expect(body).toMatchObject({ user_id: 'U-REGULAR' })
      );
    const response = await request(app.getHttpServer())
      .patch('/users/U-REGULAR')
      .set('Authorization', `Bearer ${regularToken}`)
      .send({ name: 'Guest Updated' })
      .expect(307);
    expect(response.headers.location).toBe('/auth/update/U-REGULAR');
  });

  it('returns 404 for an absent user and allows an Admin to delete a user', async () => {
    await request(app.getHttpServer())
      .get('/users/U-MISSING')
      .set('Authorization', `Bearer ${regularToken}`)
      .expect(404);
    await request(app.getHttpServer())
      .delete('/users/U-REGULAR')
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200)
      .expect(({ body }) =>
        expect(body).toMatchObject({ user_id: 'U-REGULAR' })
      );
  });
});
