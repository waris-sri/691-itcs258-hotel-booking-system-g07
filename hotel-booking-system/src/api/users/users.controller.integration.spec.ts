import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { PrismaService } from '../../prisma/prisma.service';
import { user_type } from '@prisma/client';

describe('UsersController (Integration)', () => {
  let app: INestApplication;
  let prisma: {
    users: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  const mockUser = {
    user_id: 'U001',
    name: 'Alice Smith',
    email: 'alice@example.com',
    password: 'hashedPassword',
    role: user_type.Admin,
    create_at: new Date(),
  };

  beforeAll(async () => {
    prisma = {
      users: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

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
    it('should create and return a new user (201)', async () => {
      prisma.users.create.mockResolvedValue(mockUser);

      const response = await request(app.getHttpServer())
        .post('/users')
        .send({
          name: 'Alice Smith',
          email: 'alice@example.com',
          password: 'password123',
          role: user_type.Admin,
        })
        .expect(201);

      expect(response.body).toEqual({
        ...mockUser,
        create_at: mockUser.create_at.toISOString(),
      });
      expect(prisma.users.create).toHaveBeenCalled();
    });

    it('should return 400 when creation fails', async () => {
      prisma.users.create.mockRejectedValue(new Error('Email already taken'));

      await request(app.getHttpServer())
        .post('/users')
        .send({
          name: 'Alice Smith',
          email: 'alice@example.com',
          password: 'password123',
          role: user_type.Admin,
        })
        .expect(400);
    });
  });

  describe('GET /users', () => {
    it('should return list of users (200)', async () => {
      prisma.users.findMany.mockResolvedValue([mockUser]);

      const response = await request(app.getHttpServer()).get('/users').expect(200);

      expect(response.body).toEqual([
        {
          ...mockUser,
          create_at: mockUser.create_at.toISOString(),
        },
      ]);
      expect(prisma.users.findMany).toHaveBeenCalled();
    });
  });

  describe('GET /users/admin', () => {
    it('should return list of admin users (200)', async () => {
      prisma.users.findMany.mockResolvedValue([mockUser]);

      const response = await request(app.getHttpServer()).get('/users/admin').expect(200);

      expect(response.body).toEqual([
        {
          ...mockUser,
          create_at: mockUser.create_at.toISOString(),
        },
      ]);
      expect(prisma.users.findMany).toHaveBeenCalledWith({
        where: { role: 'Admin' },
      });
    });

    it('should return 404 if no admin users exist', async () => {
      prisma.users.findMany.mockResolvedValue([]);

      await request(app.getHttpServer()).get('/users/admin').expect(404);
    });
  });

  describe('GET /users/:id', () => {
    it('should return user by id (200)', async () => {
      prisma.users.findUnique.mockResolvedValue(mockUser);

      const response = await request(app.getHttpServer()).get('/users/U001').expect(200);

      expect(response.body).toEqual({
        ...mockUser,
        create_at: mockUser.create_at.toISOString(),
      });
    });

    it('should return 404 when user not found', async () => {
      prisma.users.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer()).get('/users/U999').expect(404);
    });
  });

  describe('PATCH /users/:id', () => {
    it('should update user and return updated record (200)', async () => {
      const updatedUser = { ...mockUser, name: 'Alice Updated' };
      prisma.users.update.mockResolvedValue(updatedUser);

      const response = await request(app.getHttpServer())
        .patch('/users/U001')
        .send({ name: 'Alice Updated' })
        .expect(200);

      expect(response.body).toEqual({
        ...updatedUser,
        create_at: updatedUser.create_at.toISOString(),
      });
    });

    it('should return 404 if user to update is not found', async () => {
      prisma.users.update.mockRejectedValue({ code: 'P2025' });

      await request(app.getHttpServer())
        .patch('/users/U999')
        .send({ name: 'Nonexistent' })
        .expect(404);
    });
  });

  describe('DELETE /users/:id', () => {
    it('should remove user and return deleted record (200)', async () => {
      prisma.users.delete.mockResolvedValue(mockUser);

      const response = await request(app.getHttpServer()).delete('/users/U001').expect(200);

      expect(response.body).toEqual({
        ...mockUser,
        create_at: mockUser.create_at.toISOString(),
      });
      expect(prisma.users.delete).toHaveBeenCalledWith({
        where: { user_id: 'U001' },
      });
    });

    it('should return 404 if user to delete not found', async () => {
      prisma.users.delete.mockRejectedValue({ code: 'P2025' });

      await request(app.getHttpServer()).delete('/users/U999').expect(404);
    });
  });
});
