import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('RoomsController (e2e)', () => {
  let app: INestApplication<App>;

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
    room: {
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

  describe('POST /room', () => {
    it('should create a room', async () => {
      mockPrisma.room.create.mockResolvedValue(mockRoom);

      const response = await request(app.getHttpServer())
        .post('/room')
        .send({
          name: 'Grand Suite',
          capacity: 2,
          price_per_night: 3500,
          description: 'Scenic mountain view',
          image_url: 'http://example.com/grand.jpg',
          is_active: true,
        })
        .expect(201);

      expect(response.body).toEqual({
        success: true,
        message: 'Room created successfully.',
        data: mockRoom,
      });
      expect(mockPrisma.room.create).toHaveBeenCalled();
    });
  });

  describe('GET /room', () => {
    it('should return list of rooms', async () => {
      mockPrisma.room.findMany.mockResolvedValue([mockRoom]);

      const response = await request(app.getHttpServer())
        .get('/room')
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        message: 'Room data retrieved successfully.',
        data: [mockRoom],
      });
    });
  });

  describe('GET /room/:id', () => {
    it('should return room when found', async () => {
      mockPrisma.room.findUnique.mockResolvedValue(mockRoom);

      const response = await request(app.getHttpServer())
        .get('/room/R001')
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        message: 'Room data retrieved successfully.',
        data: mockRoom,
      });
    });

    it('should return 404 when room does not exist', async () => {
      mockPrisma.room.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer()).get('/room/R999').expect(404);
    });
  });

  describe('PATCH /room/:id', () => {
    it('should update room', async () => {
      const updated = { ...mockRoom, name: 'Grand Deluxe Suite' };
      mockPrisma.room.update.mockResolvedValue(updated);

      const response = await request(app.getHttpServer())
        .patch('/room/R001')
        .send({ name: 'Grand Deluxe Suite' })
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        message: 'Room updated successfully.',
        data: updated,
      });
    });

    it('should return 404 when room to update is not found', async () => {
      mockPrisma.room.update.mockRejectedValue({ code: 'P2025' });

      await request(app.getHttpServer())
        .patch('/room/R999')
        .send({ name: 'Nonexistent' })
        .expect(404);
    });
  });

  describe('DELETE /room/:id', () => {
    it('should remove room', async () => {
      mockPrisma.room.delete.mockResolvedValue(mockRoom);

      const response = await request(app.getHttpServer())
        .delete('/room/R001')
        .expect(200);

      expect(response.body).toEqual({
        success: true,
        message: 'Room deleted successfully.',
        data: mockRoom,
      });
    });

    it('should return 404 when room to delete is not found', async () => {
      mockPrisma.room.delete.mockRejectedValue({ code: 'P2025' });

      await request(app.getHttpServer()).delete('/room/R999').expect(404);
    });
  });
});
