import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { NotificationsController } from '../src/api/notifications/notifications.controller';
import { NotificationsService } from '../src/api/notifications/notifications.service';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { PrismaService } from '../src/prisma/prisma.service';

interface NotificationRow {
  event_id: string;
  event_type?: string;
  message?: string;
}

interface NestErrorResponse {
  statusCode: number;
  message: string | string[];
  error?: string;
}

describe('Notifications (e2e)', () => {
  let app: INestApplication<App>;

  const db = {
    create: jest.fn(),
    findMany: jest.fn(),
    findUnique: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [],
      controllers: [NotificationsController],
      providers: [
        NotificationsService,
        { provide: PrismaService, useValue: { notification_event: db } },
      ],
    }).compile();

    app = moduleRef.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true })
    );
    app.useGlobalFilters(new AllExceptionsFilter());
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => jest.clearAllMocks());

  describe('POST /notifications', () => {
    it('creates a notification (201)', async () => {
      const row: NotificationRow = {
        event_id: 'N001',
        event_type: 'Created',
        message: 'hi',
      };
      db.create.mockResolvedValue(row);

      const res = await request(app.getHttpServer())
        .post('/notifications')
        .send({ event_type: 'Created', message: 'hi' })
        .expect(201);

      expect(res.body).toEqual(row);
    });

    it('strips unknown properties before reaching the service (whitelist)', async () => {
      db.create.mockResolvedValue({});

      await request(app.getHttpServer())
        .post('/notifications')
        .send({ event_type: 'Created', message: 'hi', hacker: 'x' })
        .expect(201);

      expect(db.create).toHaveBeenCalledWith({
        data: { event_type: 'Created', message: 'hi' },
      });
    });

    it('returns 400 when required fields are missing', async () => {
      const res = await request(app.getHttpServer())
        .post('/notifications')
        .send({})
        .expect(400);

      const body = res.body as NestErrorResponse;
      expect(body.statusCode).toBe(400);
      expect(Array.isArray(body.message)).toBe(true);
      expect(db.create).not.toHaveBeenCalled();
    });

    it('returns 400 for an invalid event_type enum value', async () => {
      const res = await request(app.getHttpServer())
        .post('/notifications')
        .send({ event_type: 'NotARealType', message: 'hi' })
        .expect(400);

      const body = res.body as NestErrorResponse;
      expect(body.statusCode).toBe(400);
      expect(Array.isArray(body.message)).toBe(true);
    });
  });

  describe('GET /notifications', () => {
    it('returns the list of notifications', async () => {
      db.findMany.mockResolvedValue([{ event_id: 'N001' }]);

      const res = await request(app.getHttpServer())
        .get('/notifications')
        .expect(200);

      expect(res.body).toEqual([{ event_id: 'N001' }]);
    });
  });

  describe('GET /notifications/:id', () => {
    it('returns one notification', async () => {
      db.findUnique.mockResolvedValue({ event_id: 'N001' });

      const res = await request(app.getHttpServer())
        .get('/notifications/N001')
        .expect(200);

      expect(res.body).toEqual({ event_id: 'N001' });
    });

    it('returns 404 when not found', async () => {
      db.findUnique.mockResolvedValue(null);

      const res = await request(app.getHttpServer())
        .get('/notifications/NOPE')
        .expect(404);

      const body = res.body as NestErrorResponse;
      expect(body.statusCode).toBe(404);
      expect(body.message).toContain(
        'Notification event with ID "NOPE" not found'
      );
    });
  });

  describe('PATCH /notifications/:id', () => {
    it('updates a notification', async () => {
      db.findUnique.mockResolvedValue({ event_id: 'N001' });
      db.update.mockResolvedValue({ event_id: 'N001', message: 'new' });

      const res = await request(app.getHttpServer())
        .patch('/notifications/N001')
        .send({ message: 'new' })
        .expect(200);

      expect(res.body).toEqual({ event_id: 'N001', message: 'new' });
    });

    it('returns 404 when updating a missing notification', async () => {
      db.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer())
        .patch('/notifications/NOPE')
        .send({ message: 'new' })
        .expect(404);
    });
  });

  describe('DELETE /notifications/:id', () => {
    it('deletes a notification', async () => {
      db.findUnique.mockResolvedValue({ event_id: 'N001' });
      db.delete.mockResolvedValue({ event_id: 'N001' });

      const res = await request(app.getHttpServer())
        .delete('/notifications/N001')
        .expect(200);

      expect(res.body).toEqual({ event_id: 'N001' });
    });

    it('returns 404 when deleting a missing notification', async () => {
      db.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer())
        .delete('/notifications/NOPE')
        .expect(404);
    });
  });

  describe('unexpected errors', () => {
    it('returns 503 for an infrastructure error without leaking internals', async () => {
      db.findMany.mockRejectedValue(
        Object.assign(new Error('connection refused to db:5432'), {
          code: 'ECONNREFUSED',
        })
      );

      const res = await request(app.getHttpServer())
        .get('/notifications')
        .expect(503);

      const body = res.body as NestErrorResponse;
      expect(body.statusCode).toBe(503);
      expect(body.message).toBe(
        'Service is temporarily unavailable, please try again later.'
      );
      expect(JSON.stringify(res.body)).not.toContain('5432');
    });

    it('maps missing record to 404', async () => {
      db.findUnique.mockResolvedValue(null);

      const res = await request(app.getHttpServer())
        .patch('/notifications/N001')
        .send({ message: 'new' })
        .expect(404);

      const body = res.body as NestErrorResponse;
      expect(body.statusCode).toBe(404);
    });
  });
});
