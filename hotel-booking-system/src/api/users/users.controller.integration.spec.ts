import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { PrismaService } from '../../prisma/prisma.service';
import { user_type } from '@prisma/client';
import { JwtAuthGuard } from '../../auth/guards/jwt.auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { CacheInterceptor } from '@nestjs/cache-manager';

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

  const { password, ...userWithoutPassword } = mockUser;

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
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({
        canActivate: (context: any) => {
          const req = context.switchToHttp().getRequest();
          req.user = { user_id: 'U001', role: user_type.Admin };
          return true;
        },
      })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .overrideInterceptor(CacheInterceptor)
      .useValue({
        intercept: (_context: any, next: any) => next.handle(),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /users (register)', () => {
    it('should redirect to /auth/register (307)', async () => {
      const response = await request(app.getHttpServer())
        .post('/users')
        .expect(307);

      expect(response.headers.location).toBe('/auth/register');
    });
  });

  describe('POST /users/login', () => {
    it('should redirect to /auth/login (307)', async () => {
      const response = await request(app.getHttpServer())
        .post('/users/login')
        .expect(307);

      expect(response.headers.location).toBe('/auth/login');
    });
  });

  describe('GET /users', () => {
    it('should return all users (200)', async () => {
      prisma.users.findMany.mockResolvedValue([userWithoutPassword]);

      const response = await request(app.getHttpServer())
        .get('/users')
        .expect(200);

      expect(response.body).toEqual([
        {
          ...userWithoutPassword,
          create_at: mockUser.create_at.toISOString(),
        },
      ]);
      expect(prisma.users.findMany).toHaveBeenCalledWith({
        omit: {
          password: true,
        },
      });
    });
  });

  describe('GET /users/admin', () => {
    it('should return admin users (200)', async () => {
      prisma.users.findMany.mockResolvedValue([userWithoutPassword]);

      const response = await request(app.getHttpServer())
        .get('/users/admin')
        .expect(200);

      expect(response.body).toEqual([
        {
          ...userWithoutPassword,
          create_at: mockUser.create_at.toISOString(),
        },
      ]);
      expect(prisma.users.findMany).toHaveBeenCalledWith({
        where: { role: 'Admin' },
        omit: {
          password: true,
        },
      });
    });

    it('should return 404 if no admin users exist', async () => {
      prisma.users.findMany.mockResolvedValue([]);

      await request(app.getHttpServer()).get('/users/admin').expect(404);
    });
  });

  describe('GET /users/profile', () => {
    it('should return current user profile (200)', async () => {
      prisma.users.findUnique.mockResolvedValue(userWithoutPassword);

      const response = await request(app.getHttpServer())
        .get('/users/profile')
        .expect(200);

      expect(response.body).toEqual({
        ...userWithoutPassword,
        create_at: mockUser.create_at.toISOString(),
      });
      expect(prisma.users.findUnique).toHaveBeenCalledWith({
        where: { user_id: 'U001' },
        omit: { password: true },
      });
    });
  });

  describe('GET /users/:id', () => {
    it('should return user by id (200)', async () => {
      prisma.users.findUnique.mockResolvedValue(userWithoutPassword);

      const response = await request(app.getHttpServer())
        .get('/users/U001')
        .expect(200);

      expect(response.body).toEqual({
        ...userWithoutPassword,
        create_at: mockUser.create_at.toISOString(),
      });
      expect(prisma.users.findUnique).toHaveBeenCalledWith({
        where: { user_id: 'U001' },
        omit: { password: true },
      });
    });

    it('should return 404 when user not found', async () => {
      prisma.users.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer()).get('/users/U999').expect(404);
    });
  });

  describe('PATCH /users/:id', () => {
    it('should redirect to /auth/update/:id (307)', async () => {
      const response = await request(app.getHttpServer())
        .patch('/users/U001')
        .send({ name: 'Alice Updated' })
        .expect(307);

      expect(response.headers.location).toBe('/auth/update/U001');
    });
  });

  describe('DELETE /users/:id', () => {
    it('should remove user and return deleted record (200)', async () => {
      prisma.users.delete.mockResolvedValue(userWithoutPassword);

      const response = await request(app.getHttpServer())
        .delete('/users/U001')
        .expect(200);

      expect(response.body).toEqual({
        ...userWithoutPassword,
        create_at: mockUser.create_at.toISOString(),
      });
      expect(prisma.users.delete).toHaveBeenCalledWith({
        where: { user_id: 'U001' },
        omit: {
          password: true,
        },
      });
    });

    it('should return 404 if user to delete not found', async () => {
      prisma.users.delete.mockRejectedValue({ code: 'P2025' });

      await request(app.getHttpServer()).delete('/users/U999').expect(404);
    });
  });
});
