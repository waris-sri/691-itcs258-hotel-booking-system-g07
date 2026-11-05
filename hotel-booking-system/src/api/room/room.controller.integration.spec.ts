import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { RoomController } from './room.controller';
import { RoomService } from './room.service';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from '../../auth/guards/jwt.auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { CacheInterceptor } from '@nestjs/cache-manager';

describe('RoomController (Integration)', () => {
  let app: INestApplication;
  let prisma: {
    room: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  const mockRoom = {
    room_id: 'R001',
    name: 'Presidential Suite',
    capacity: 4,
    price_per_night: 5000,
    description: 'Luxury suite',
    image_url: 'http://example.com/suite.jpg',
    is_active: true,
  };

  beforeAll(async () => {
    prisma = {
      room: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [RoomController],
      providers: [
        RoomService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .overrideInterceptor(CacheInterceptor)
      .useValue({ intercept: (_ctx, next) => next.handle() })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /room', () => {
    it('should create and return a new room (201)', async () => {
      prisma.room.create.mockResolvedValue(mockRoom);

      const payload = {
        name: 'Presidential Suite',
        capacity: 4,
        price_per_night: 5000,
        description: 'Luxury suite',
        image_url: 'http://example.com/suite.jpg',
        is_active: true,
      };

      const response = await request(app.getHttpServer()).post('/room').send(payload).expect(201);

      expect(response.body).toEqual(mockRoom);
      expect(prisma.room.create).toHaveBeenCalled();
    });

    it('should return 400 when room creation fails in service', async () => {
      prisma.room.create.mockRejectedValue(new Error('Database error'));

      await request(app.getHttpServer())
        .post('/room')
        .send({
          name: 'Invalid Room',
          capacity: 1,
          price_per_night: 100,
        })
        .expect(400);
    });
  });

  describe('GET /room', () => {
    it('should return an array of rooms (200)', async () => {
      prisma.room.findMany.mockResolvedValue([mockRoom]);

      const response = await request(app.getHttpServer()).get('/room').expect(200);

      expect(response.body).toEqual([mockRoom]);
      expect(prisma.room.findMany).toHaveBeenCalled();
    });
  });

  describe('GET /room/:id', () => {
    it('should return a single room by id (200)', async () => {
      prisma.room.findUnique.mockResolvedValue(mockRoom);

      const response = await request(app.getHttpServer()).get('/room/R001').expect(200);

      expect(response.body).toEqual(mockRoom);
      expect(prisma.room.findUnique).toHaveBeenCalledWith({
        where: { room_id: 'R001' },
      });
    });

    it('should return 404 when room is not found', async () => {
      prisma.room.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer()).get('/room/R999').expect(404);
    });
  });

  describe('PATCH /room/:id', () => {
    it('should update room details (200)', async () => {
      const updated = { ...mockRoom, name: 'Renovated Suite' };
      prisma.room.update.mockResolvedValue(updated);

      const response = await request(app.getHttpServer())
        .patch('/room/R001')
        .send({ name: 'Renovated Suite' })
        .expect(200);

      expect(response.body).toEqual(updated);
      expect(prisma.room.update).toHaveBeenCalled();
    });

    it('should return 404 if room to update is not found', async () => {
      prisma.room.update.mockRejectedValue({ code: 'P2025' });

      await request(app.getHttpServer())
        .patch('/room/R999')
        .send({ name: 'Nonexistent' })
        .expect(404);
    });
  });

  describe('DELETE /room/:id', () => {
    it('should delete a room (200)', async () => {
      prisma.room.delete.mockResolvedValue(mockRoom);

      const response = await request(app.getHttpServer()).delete('/room/R001').expect(200);

      expect(response.body).toEqual(mockRoom);
      expect(prisma.room.delete).toHaveBeenCalledWith({
        where: { room_id: 'R001' },
      });
    });

    it('should return 404 if room to delete is not found', async () => {
      prisma.room.delete.mockRejectedValue({ code: 'P2025' });

      await request(app.getHttpServer()).delete('/room/R999').expect(404);
    });
  });

  describe('PATCH /room/deactivate/:id', () => {
    it('should deactivate room (200)', async () => {
      const deactivated = { ...mockRoom, is_active: false };
      prisma.room.update.mockResolvedValue(deactivated);

      const response = await request(app.getHttpServer())
        .patch('/room/deactivate/R001')
        .expect(200);

      expect(response.body).toEqual(deactivated);
      expect(prisma.room.update).toHaveBeenCalledWith({
        where: { room_id: 'R001' },
        data: { is_active: false },
      });
    });

    it('should return 404 when deactivating non-existent room', async () => {
      prisma.room.update.mockRejectedValue({ code: 'P2025' });

      await request(app.getHttpServer()).patch('/room/deactivate/R999').expect(404);
    });
  });

  describe('PATCH /room/activate/:id', () => {
    it('should activate room (200)', async () => {
      const activated = { ...mockRoom, is_active: true };
      prisma.room.update.mockResolvedValue(activated);

      const response = await request(app.getHttpServer()).patch('/room/activate/R001').expect(200);

      expect(response.body).toEqual(activated);
      expect(prisma.room.update).toHaveBeenCalled();
    });

    it('should return 404 when activating non-existent room', async () => {
      prisma.room.update.mockRejectedValue({ code: 'P2025' });

      await request(app.getHttpServer()).patch('/room/activate/R999').expect(404);
    });
  });
});
