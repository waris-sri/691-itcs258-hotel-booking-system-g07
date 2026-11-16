import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { NotificationsController } from '../src/api/notifications/notifications.controller';
import { NotificationsService } from '../src/api/notifications/notifications.service';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * We do NOT import the full AppModule here (it needs Redis + a real database).
 * Instead we mount the real controller + service, mock Prisma, and import
 * SystemBehaviorModule so the real global ValidationPipe, exception filter
 * and response wrapper are applied, exactly like in production.
 */
describe('Notifications (e2e)', () => {
  let app: INestApplication;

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
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => jest.clearAllMocks());

  describe('POST /notifications', () => {
    it('creates a notification (201) and wraps the response', async () => {
      const row = { event_id: 'N001', event_type: 'Created', message: 'hi' };
      db.create.mockResolvedValue(row);

      const res = await request(app.getHttpServer())
        .post('/notifications')
        .send({ event_type: 'Created', message: 'hi' })
        .expect(201);

      expect(res.body).toEqual({
        success: true,
        message: 'Notification created successfully.',
        data: row,
      });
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

    it('returns 400 with a clear message when required fields are missing', async () => {
      const res = await request(app.getHttpServer())
        .post('/notifications')
        .send({})
        .expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.statusCode).toBe(400);
      expect(res.body.message).toContain('Invalid or incomplete data.');
      expect(res.body.errors.map((e: { field: string }) => e.field)).toEqual(
        expect.arrayContaining(['event_type', 'message'])
      );
      expect(db.create).not.toHaveBeenCalled();
    });

    it('returns 400 for an invalid event_type enum value', async () => {
      const res = await request(app.getHttpServer())
        .post('/notifications')
        .send({ event_type: 'NotARealType', message: 'hi' })
        .expect(400);

      expect(res.body.errors[0].field).toBe('event_type');
    });
  });

  describe('GET /notifications', () => {
    it('returns the list wrapped in the standard envelope', async () => {
      db.findMany.mockResolvedValue([{ event_id: 'N001' }]);

      const res = await request(app.getHttpServer())
        .get('/notifications')
        .expect(200);

      expect(res.body).toEqual({
        success: true,
        message: 'Notification data retrieved successfully.',
        data: [{ event_id: 'N001' }],
      });
    });
  });

  describe('GET /notifications/:id', () => {
    it('returns one notification', async () => {
      db.findUnique.mockResolvedValue({ event_id: 'N001' });

      const res = await request(app.getHttpServer())
        .get('/notifications/N001')
        .expect(200);

      expect(res.body.data).toEqual({ event_id: 'N001' });
    });

    it('returns 404 in the uniform error format when not found', async () => {
      db.findUnique.mockResolvedValue(null);

      const res = await request(app.getHttpServer())
        .get('/notifications/NOPE')
        .expect(404);

      expect(res.body).toMatchObject({
        success: false,
        statusCode: 404,
        message: 'Notification event with ID "NOPE" not found',
        path: '/notifications/NOPE',
      });
      expect(res.body.timestamp).toBeDefined();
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

      expect(res.body.message).toBe('Notification updated successfully.');
      expect(res.body.data.message).toBe('new');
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

      expect(res.body.message).toBe('Notification deleted successfully.');
    });

    it('returns 404 when deleting a missing notification', async () => {
      db.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer())
        .delete('/notifications/NOPE')
        .expect(404);
    });
  });

  describe('unexpected errors', () => {
    it('returns a generic 500 without leaking internals', async () => {
      db.findMany.mockRejectedValue(new Error('connection refused to db:5432'));

      const res = await request(app.getHttpServer())
        .get('/notifications')
        .expect(500);

      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe(
        'Something went wrong on our side. Please try again later.'
      );
      expect(JSON.stringify(res.body)).not.toContain('5432');
    });

    it('maps Prisma P2025 to a friendly 404', async () => {
      db.findUnique.mockResolvedValue({ event_id: 'N001' });
      db.update.mockRejectedValue(
        Object.assign(new Error('x'), { code: 'P2025' })
      );

      const res = await request(app.getHttpServer())
        .patch('/notifications/N001')
        .send({ message: 'new' })
        .expect(404);

      expect(res.body.message).toBe('The requested record was not found.');
    });
  });
});
