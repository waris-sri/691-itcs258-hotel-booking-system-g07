import { INestApplication } from '@nestjs/common';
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
  create_at: Date;
}

interface LoginResponse {
  access_token: string;
}

describe('UsersController (e2e)', () => {
  let app: INestApplication<App>;
  let adminToken: string;
  let regularToken: string;
  const users: TestUser[] = [];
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
    prisma.users.findMany.mockImplementation(
      ({
        where,
        omit,
      }: {
        where?: { role?: user_type };
        omit?: { password?: boolean };
      } = {}) => {
        const matching =
          where?.role ?
            users.filter((user) => user.role === where.role)
          : users;
        if (omit?.password) {
          return Promise.resolve(
            matching.map((user) => {
              const withoutPassword: Partial<TestUser> = { ...user };
              delete withoutPassword.password;
              return withoutPassword;
            })
          );
        }
        return Promise.resolve(matching);
      }
    );
    prisma.users.delete.mockImplementation(
      ({ where }: { where: { user_id: string } }) => {
        const user = users.find(
          (candidate) => candidate.user_id === where.user_id
        );
        if (!user) {
          return Promise.reject(
            Object.assign(new Error('Record not found'), { code: 'P2025' })
          );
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
      .expect(200);
  });
});
