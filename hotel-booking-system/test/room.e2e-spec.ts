import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import { user_type } from '@prisma/client';

describe('RoomController (e2e)', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;
  let adminToken: string;
  let regularToken: string;

  const mockAdmin = {
    user_id: 'U-ADMIN',
    name: 'Admin User',
    email: 'admin@hotel.com',
    role: user_type.Admin,
  };

  const mockRegularUser = {
    user_id: 'U-REGULAR',
    name: 'Regular Guest',
    email: 'guest@hotel.com',
    role: user_type.Regular,
  };

  const mockRoom = {
    room_id: 'R001',
    name: 'Grand Suite',
    capacity: 2,
    price_per_night: 3500,
    description: 'Scenic mountain view',
    image_url: 'http://example.com/grand.jpg',
    is_active: true,
  };

  const mockPrisma = {
    $connect: jest.fn(),
    $disconnect: jest.fn(),
    users: {
      findUnique: jest.fn(),
    },
    room: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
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

  describe('Authentication and Authorization', () => {
    it('should return 403 Forbidden when calling protected endpoint without token', async () => {
      await request(app.getHttpServer()).get('/room').expect(403);
    });

    it('should return 403 Forbidden when Regular user tries to create a room (Admin only)', async () => {
      await request(app.getHttpServer())
        .post('/room')
        .set('Authorization', `Bearer ${regularToken}`)
        .send({
          name: 'Forbidden Suite',
          capacity: 2,
          price_per_night: 1000,
        })
        .expect(403);
    });
  });

  describe('POST /room', () => {
    it('should allow Admin to create a room', async () => {
      mockPrisma.room.create.mockResolvedValue(mockRoom);

      const response = await request(app.getHttpServer())
        .post('/room')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Grand Suite',
          capacity: 2,
          price_per_night: 3500,
          description: 'Scenic mountain view',
          image_url: 'http://example.com/grand.jpg',
          is_active: true,
        })
        .expect(201);

      expect(response.body).toEqual(mockRoom);
      expect(mockPrisma.room.create).toHaveBeenCalled();
    });
  });

  describe('GET /room', () => {
    it('should return list of rooms with valid token', async () => {
      mockPrisma.room.findMany.mockResolvedValue([mockRoom]);

      const response = await request(app.getHttpServer())
        .get('/room')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toEqual([mockRoom]);
    });
  });

  describe('GET /room/:id', () => {
    it('should return room when found', async () => {
      mockPrisma.room.findUnique.mockResolvedValue(mockRoom);

      const response = await request(app.getHttpServer())
        .get('/room/R001')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toEqual(mockRoom);
    });

    it('should return 404 when room does not exist', async () => {
      mockPrisma.room.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer())
        .get('/room/R999')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(404);
    });
  });

  describe('PATCH /room/:id', () => {
    it('should allow Admin to update room', async () => {
      const updated = { ...mockRoom, name: 'Grand Deluxe Suite' };
      mockPrisma.room.update.mockResolvedValue(updated);

      const response = await request(app.getHttpServer())
        .patch('/room/R001')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Grand Deluxe Suite' })
        .expect(200);

      expect(response.body).toEqual(updated);
    });
  });

  describe('DELETE /room/:id', () => {
    it('should allow Admin to remove room', async () => {
      mockPrisma.room.delete.mockResolvedValue(mockRoom);

      const response = await request(app.getHttpServer())
        .delete('/room/R001')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toEqual(mockRoom);
    });
  });

  describe('PATCH /room/deactivate/:id', () => {
    it('should allow Admin to deactivate room', async () => {
      const deactivated = { ...mockRoom, is_active: false };
      mockPrisma.room.update.mockResolvedValue(deactivated);

      const response = await request(app.getHttpServer())
        .patch('/room/deactivate/R001')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toEqual(deactivated);
    });
  });

  describe('PATCH /room/activate/:id', () => {
    it('should allow Admin to activate room', async () => {
      const activated = { ...mockRoom, is_active: true };
      mockPrisma.room.update.mockResolvedValue(activated);

      const response = await request(app.getHttpServer())
        .patch('/room/activate/R001')
        .set('Authorization', `Bearer ${adminToken}`)
        .expect(200);

      expect(response.body).toEqual(activated);
    });
  });
});
