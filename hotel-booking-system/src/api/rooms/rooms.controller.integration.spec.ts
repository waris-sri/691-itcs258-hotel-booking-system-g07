import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { RoomsController } from './rooms.controller';
import { RoomsService } from './rooms.service';
import { PrismaService } from '../../prisma/prisma.service';
import { JwtAuthGuard } from '../../auth/guards/jwt.auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { CacheInterceptor } from '@nestjs/cache-manager';

describe('RoomsController (Integration)', () => {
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
      controllers: [RoomsController],
      providers: [
        RoomsService,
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
      .useValue({ intercept: (_ctx: any, next: any) => next.handle() })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true })
    );
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /rooms', () => {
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

      const response = await request(app.getHttpServer())
        .post('/rooms')
        .send(payload)
        .expect(201);

      expect(response.body).toEqual(mockRoom);
      expect(prisma.room.create).toHaveBeenCalled();
    });

    it('should return 400 when room creation fails in service', async () => {
      prisma.room.create.mockRejectedValue(new Error('Database error'));

      await request(app.getHttpServer())
        .post('/rooms')
        .send({
          name: 'Invalid Room',
          capacity: 1,
          price_per_night: 100,
        })
        .expect(400);
    });
  });

  describe('GET /rooms', () => {
    it('should return an array of rooms (200) without query', async () => {
      prisma.room.findMany.mockResolvedValue([mockRoom]);

      const response = await request(app.getHttpServer())
        .get('/rooms')
        .expect(200);

      expect(response.body).toEqual([mockRoom]);
      expect(prisma.room.findMany).toHaveBeenCalled();
    });

    it('should filter rooms when query parameters are provided (200)', async () => {
      prisma.room.findMany.mockResolvedValue([mockRoom]);

      const response = await request(app.getHttpServer())
        .get('/rooms')
        .query({
          name: 'Suite',
          min_capacity: 2,
          max_capacity: 6,
          min_price: 1000,
          max_price: 6000,
          check_in_datetime: '2026-12-01T14:00:00.000Z',
          check_out_datetime: '2026-12-05T12:00:00.000Z',
        })
        .expect(200);

      expect(response.body).toEqual([mockRoom]);
      expect(prisma.room.findMany).toHaveBeenCalledWith({
        where: expect.objectContaining({
          is_active: true,
          name: { contains: 'Suite', mode: 'insensitive' },
          capacity: { gte: 2, lte: 6 },
          price_per_night: { gte: 1000, lte: 6000 },
          booking: expect.any(Object),
        }),
        orderBy: { capacity: 'asc' },
      });
    });

    it('should return 400 when check-out is before check-in', async () => {
      await request(app.getHttpServer())
        .get('/rooms')
        .query({
          check_in_datetime: '2026-12-05T14:00:00.000Z',
          check_out_datetime: '2026-12-01T12:00:00.000Z',
        })
        .expect(400);
    });

    it('should return 400 when only check-in date is provided', async () => {
      await request(app.getHttpServer())
        .get('/rooms')
        .query({
          check_in_datetime: '2026-12-01T14:00:00.000Z',
        })
        .expect(400);
    });

    it('should return 400 when min_capacity > max_capacity', async () => {
      await request(app.getHttpServer())
        .get('/rooms')
        .query({
          min_capacity: 10,
          max_capacity: 2,
        })
        .expect(400);
    });

    it('should return 400 when min_price > max_price', async () => {
      await request(app.getHttpServer())
        .get('/rooms')
        .query({
          min_price: 5000,
          max_price: 1000,
        })
        .expect(400);
    });
  });

  describe('GET /rooms/search', () => {
    it('should return available rooms using dedicated search route (200)', async () => {
      prisma.room.findMany.mockResolvedValue([mockRoom]);

      const response = await request(app.getHttpServer())
        .get('/rooms/search')
        .query({
          name: 'Presidential',
          min_capacity: 2,
        })
        .expect(200);

      expect(response.body).toEqual([mockRoom]);
      expect(prisma.room.findMany).toHaveBeenCalled();
    });
  });

  describe('GET /rooms/active', () => {
    it('should return active rooms (200)', async () => {
      prisma.room.findMany.mockResolvedValue([mockRoom]);

      const response = await request(app.getHttpServer())
        .get('/rooms/active')
        .expect(200);

      expect(response.body).toEqual([mockRoom]);
      expect(prisma.room.findMany).toHaveBeenCalledWith({
        where: { is_active: true },
      });
    });
  });

  describe('GET /rooms/:id', () => {
    it('should return a single room by id (200)', async () => {
      prisma.room.findUnique.mockResolvedValue(mockRoom);

      const response = await request(app.getHttpServer())
        .get('/rooms/R001')
        .expect(200);

      expect(response.body).toEqual(mockRoom);
      expect(prisma.room.findUnique).toHaveBeenCalledWith({
        where: { room_id: 'R001' },
      });
    });

    it('should return 404 when room is not found', async () => {
      prisma.room.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer()).get('/rooms/R999').expect(404);
    });
  });

  describe('PATCH /rooms/:id', () => {
    it('should update room details (200)', async () => {
      const updated = { ...mockRoom, name: 'Renovated Suite' };
      prisma.room.update.mockResolvedValue(updated);

      const response = await request(app.getHttpServer())
        .patch('/rooms/R001')
        .send({ name: 'Renovated Suite' })
        .expect(200);

      expect(response.body).toEqual(updated);
      expect(prisma.room.update).toHaveBeenCalled();
    });

    it('should return 404 if room to update is not found', async () => {
      prisma.room.update.mockRejectedValue({ code: 'P2025' });

      await request(app.getHttpServer())
        .patch('/rooms/R999')
        .send({ name: 'Nonexistent' })
        .expect(404);
    });
  });

  describe('DELETE /rooms/:id', () => {
    it('should delete a room (200)', async () => {
      prisma.room.delete.mockResolvedValue(mockRoom);

      const response = await request(app.getHttpServer())
        .delete('/rooms/R001')
        .expect(200);

      expect(response.body).toEqual(mockRoom);
      expect(prisma.room.delete).toHaveBeenCalledWith({
        where: { room_id: 'R001' },
      });
    });

    it('should return 404 if room to delete is not found', async () => {
      prisma.room.delete.mockRejectedValue({ code: 'P2025' });

      await request(app.getHttpServer()).delete('/rooms/R999').expect(404);
    });
  });
});
