import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { user_type } from '@prisma/client';

describe('UsersController (e2e)', () => {
  let app: INestApplication<App>;

  const mockAdmin = {
    user_id: 'U-ADMIN',
    name: 'Admin Boss',
    email: 'boss@hotel.com',
    password: 'hashedPassword',
    role: user_type.Admin,
    create_at: new Date(),
  };

  const mockRegularUser = {
    user_id: 'U-REGULAR',
    name: 'Guest One',
    email: 'guest@hotel.com',
    password: 'hashedPassword',
    role: user_type.Regular,
    create_at: new Date(),
  };

  const mockPrisma = {
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    users: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(mockPrisma)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /users', () => {
    it('should create a new user (201)', async () => {
      mockPrisma.users.create.mockResolvedValue(mockRegularUser);

      const response = await request(app.getHttpServer())
        .post('/users')
        .send({
          name: 'Guest One',
          email: 'guest@hotel.com',
          password: 'password123',
          role: user_type.Regular,
        })
        .expect(201);

      expect(response.body).toEqual({
        success: true,
        message: 'User created successfully.',
        data: {
          ...mockRegularUser,
          create_at: mockRegularUser.create_at.toISOString(),
        },
      });
    });
  });

  describe('GET /users', () => {
    it('should return list of users (200)', async () => {
      mockPrisma.users.findMany.mockResolvedValue([mockAdmin, mockRegularUser]);

      const response = await request(app.getHttpServer())
        .get('/users')
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        message: 'User data retrieved successfully.',
        data: [
          { ...mockAdmin, create_at: mockAdmin.create_at.toISOString() },
          {
            ...mockRegularUser,
            create_at: mockRegularUser.create_at.toISOString(),
          },
        ],
      });
    });
  });

  describe('GET /users/admin', () => {
    it('should return admin users (200)', async () => {
      mockPrisma.users.findMany.mockResolvedValue([mockAdmin]);

      const response = await request(app.getHttpServer())
        .get('/users/admin')
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        message: 'User data retrieved successfully.',
        data: [{ ...mockAdmin, create_at: mockAdmin.create_at.toISOString() }],
      });
    });

    it('should return 404 when no admin users exist', async () => {
      mockPrisma.users.findMany.mockResolvedValue([]);

      await request(app.getHttpServer()).get('/users/admin').expect(404);
    });
  });

  describe('GET /users/:id', () => {
    it('should return user by id (200)', async () => {
      mockPrisma.users.findUnique.mockResolvedValue(mockRegularUser);

      const response = await request(app.getHttpServer())
        .get('/users/U-REGULAR')
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        message: 'User data retrieved successfully.',
        data: {
          ...mockRegularUser,
          create_at: mockRegularUser.create_at.toISOString(),
        },
      });
    });

    it('should return 404 when user not found', async () => {
      mockPrisma.users.findUnique.mockResolvedValue(null);

      const response = await request(app.getHttpServer())
        .get('/users/U-NONEXISTENT')
        .expect(404);

      expect((response.body as Record<string, unknown>).message).toBe(
        'User Not Found'
      );
    });
  });

  describe('PATCH /users/:id', () => {
    it('should update user and return updated record (200)', async () => {
      const updatedUser = { ...mockRegularUser, name: 'Guest Updated' };
      mockPrisma.users.update.mockResolvedValue(updatedUser);

      const response = await request(app.getHttpServer())
        .patch('/users/U-REGULAR')
        .send({ name: 'Guest Updated' })
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        message: 'User updated successfully.',
        data: {
          ...updatedUser,
          create_at: updatedUser.create_at.toISOString(),
        },
      });
    });

    it('should return 404 when user to update not found', async () => {
      mockPrisma.users.update.mockRejectedValue({ code: 'P2025' });

      await request(app.getHttpServer())
        .patch('/users/U-NONEXISTENT')
        .send({ name: 'Guest' })
        .expect(404);
    });
  });

  describe('DELETE /users/:id', () => {
    it('should delete user and return deleted record (200)', async () => {
      mockPrisma.users.delete.mockResolvedValue(mockRegularUser);

      const response = await request(app.getHttpServer())
        .delete('/users/U-REGULAR')
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        message: 'User deleted successfully.',
        data: {
          ...mockRegularUser,
          create_at: mockRegularUser.create_at.toISOString(),
        },
      });
    });

    it('should return 404 when user to delete not found', async () => {
      mockPrisma.users.delete.mockRejectedValue({ code: 'P2025' });

      await request(app.getHttpServer())
        .delete('/users/U-NONEXISTENT')
        .expect(404);
    });
  });
});
