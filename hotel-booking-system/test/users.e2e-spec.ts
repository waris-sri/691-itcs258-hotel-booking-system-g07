import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { user_type } from '@prisma/client';

describe('UsersController (e2e)', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;
  let adminToken: string;
  let regularToken: string;

  const mockAdmin = {
    user_id: 'U-ADMIN',
    name: 'Admin Boss',
    email: 'boss@hotel.com',
    role: user_type.Admin,
    create_at: new Date(),
  };

  const mockRegularUser = {
    user_id: 'U-REGULAR',
    name: 'Guest One',
    email: 'guest@hotel.com',
    role: user_type.Regular,
    create_at: new Date(),
  };

  const mockPrisma = {
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    users: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeAll(async () => {
    process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-jwt-secret';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .compile();

    app = moduleFixture.createNestApplication();
    jwtService = moduleFixture.get<JwtService>(JwtService);

    adminToken = jwtService.sign(
      { sub: mockAdmin.user_id, role: mockAdmin.role },
      { secret: process.env.JWT_SECRET },
    );

    regularToken = jwtService.sign(
      { sub: mockRegularUser.user_id, role: mockRegularUser.role },
      { secret: process.env.JWT_SECRET },
    );

    await app.init();
  });

  beforeEach(() => {
    mockPrisma.users.findUnique.mockImplementation(({ where }: { where: { user_id: string } }) => {
      if (where.user_id === mockAdmin.user_id) return Promise.resolve(mockAdmin);
      if (where.user_id === mockRegularUser.user_id) return Promise.resolve(mockRegularUser);
      return Promise.resolve(null);
    });
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Public Endpoints', () => {
    it('POST /users should redirect to /auth/register with status 307 without token', async () => {
      const response = await request(app.getHttpServer()).post('/users').expect(307);

      expect(response.headers.location).toBe('/auth/register');
    });

    it('POST /users/login should redirect to /auth/login with status 307 without token', async () => {
      const response = await request(app.getHttpServer()).post('/users/login').expect(307);

      expect(response.headers.location).toBe('/auth/login');
    });
  });

  describe('Authentication and Authorization', () => {
    it('GET /users without token should return 403 Forbidden', async () => {
      await request(app.getHttpServer()).get('/users').expect(403);
    });

    it('GET /users with Regular user token should return 403 Forbidden (Admin only)', async () => {
      await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${regularToken}`)
        .expect(403);
    });

    it('DELETE /users/:id with Regular user token should return 403 Forbidden (Admin only)', async () => {
      await request(app.getHttpServer())
        .delete('/users/U-REGULAR')
        .set('Authorization', `Bearer ${regularToken}`)
        .expect(403);
    });
  });

  describe('Admin Endpoints', () => {
    it('GET /users with Admin token should return list of users (200)', async () => {
      mockPrisma.users.findMany.mockResolvedValue([mockAdmin, mockRegularUser]);

      const response = await request(app.getHttpServer())
        .get('/users')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toEqual([
        { ...mockAdmin, create_at: mockAdmin.create_at.toISOString() },
        { ...mockRegularUser, create_at: mockRegularUser.create_at.toISOString() },
      ]);
    });

    it('GET /users/admin with Admin token should return admin users (200)', async () => {
      mockPrisma.users.findMany.mockResolvedValue([mockAdmin]);

      const response = await request(app.getHttpServer())
        .get('/users/admin')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toEqual([
        { ...mockAdmin, create_at: mockAdmin.create_at.toISOString() },
      ]);
    });

    it('DELETE /users/:id with Admin token should delete user (200)', async () => {
      mockPrisma.users.delete.mockResolvedValue(mockRegularUser);

      const response = await request(app.getHttpServer())
        .delete('/users/U-REGULAR')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toEqual({
        ...mockRegularUser,
        create_at: mockRegularUser.create_at.toISOString(),
      });
    });
  });

  describe('Authenticated User Endpoints', () => {
    it('GET /users/profile with valid token should return current user profile', async () => {
      const response = await request(app.getHttpServer())
        .get('/users/profile')
        .set('Authorization', `Bearer ${regularToken}`)
        .expect(200);

      expect(response.body).toEqual({
        ...mockRegularUser,
        create_at: mockRegularUser.create_at.toISOString(),
      });
    });

    it('GET /users/:id with valid token should return user', async () => {
      const response = await request(app.getHttpServer())
        .get('/users/U-REGULAR')
        .set('Authorization', `Bearer ${regularToken}`)
        .expect(200);

      expect(response.body).toEqual({
        ...mockRegularUser,
        create_at: mockRegularUser.create_at.toISOString(),
      });
    });

    it('GET /users/:id should return 404 when user not found', async () => {
      const response = await request(app.getHttpServer())
        .get('/users/U-NONEXISTENT')
        .set('Authorization', `Bearer ${regularToken}`)
        .expect(404);

      expect((response.body as Record<string, unknown>).message).toBe('User Not Found');
    });

    it('PATCH /users/:id should redirect to /auth/update/:id with status 307', async () => {
      const response = await request(app.getHttpServer())
        .patch('/users/U-REGULAR')
        .set('Authorization', `Bearer ${regularToken}`)
        .send({ name: 'Guest Updated' })
        .expect(307);

      expect(response.headers.location).toBe('/auth/update/U-REGULAR');
    });
  });
});
