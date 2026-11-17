import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import { NotificationsController } from '../src/api/notifications/notifications.controller';
import { NotificationsService } from '../src/api/notifications/notifications.service';
import { AllExceptionsFilter } from '../src/common/filters/all-exceptions.filter';
import { PrismaService } from '../src/prisma/prisma.service';
import { JwtAuthGuard } from '../src/auth/guards/jwt.auth.guard';
import { RolesGuard } from '../src/auth/guards/roles.guard';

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
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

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
        message: 'Booking B001 created',
      };
      db.create.mockResolvedValue(row);

      const res = await request(app.getHttpServer())
        .post('/notifications')
        .send({
          event_type: 'Created',
          message: 'Booking B001 created',
          booking_id: 'B001',
        })
        .expect(201);

      expect(res.body).toEqual(row);
      expect(db.create).toHaveBeenCalledWith({
        data: {
          event_type: 'Created',
          message: 'Booking B001 created',
          booking_id: 'B001',
        },
      });
    });

    it('rejects invalid payloads with 400', async () => {
      const res = await request(app.getHttpServer())
        .post('/notifications')
        .send({ event_type: 'InvalidType' })
        .expect(400);

      const body = res.body as NestErrorResponse;
      expect(body.statusCode).toBe(400);
      expect(db.create).not.toHaveBeenCalled();
    });
  });

  describe('GET /notifications', () => {
    it('returns a list of notifications (200)', async () => {
      const rows: NotificationRow[] = [
        { event_id: 'N002', event_type: 'Cancelled' },
        { event_id: 'N001', event_type: 'Created' },
      ];
      db.findMany.mockResolvedValue(rows);

      const res = await request(app.getHttpServer())
        .get('/notifications')
        .expect(200);

      expect(res.body).toEqual(rows);
      expect(db.findMany).toHaveBeenCalledWith({
        orderBy: { created_at: 'desc' },
      });
    });
  });

  describe('GET /notifications/:id', () => {
    it('returns a notification when found (200)', async () => {
      const row: NotificationRow = {
        event_id: 'N001',
        event_type: 'Created',
        message: 'Booking created',
      };
      db.findUnique.mockResolvedValue(row);

      const res = await request(app.getHttpServer())
        .get('/notifications/N001')
        .expect(200);

      expect(res.body).toEqual(row);
      expect(db.findUnique).toHaveBeenCalledWith({
        where: { event_id: 'N001' },
      });
    });

    it('returns 404 when notification does not exist', async () => {
      db.findUnique.mockResolvedValue(null);

      const res = await request(app.getHttpServer())
        .get('/notifications/N999')
        .expect(404);

      const body = res.body as NestErrorResponse;
      expect(body.statusCode).toBe(404);
      expect(body.message).toContain('N999');
    });
  });

  describe('PATCH /notifications/:id', () => {
    it('updates a notification when found (200)', async () => {
      const existing: NotificationRow = {
        event_id: 'N001',
        event_type: 'Created',
        message: 'old message',
      };
      const updated: NotificationRow = {
        event_id: 'N001',
        event_type: 'Created',
        message: 'new message',
      };

      db.findUnique.mockResolvedValue(existing);
      db.update.mockResolvedValue(updated);

      const res = await request(app.getHttpServer())
        .patch('/notifications/N001')
        .send({ message: 'new message' })
        .expect(200);

      expect(res.body).toEqual(updated);
      expect(db.update).toHaveBeenCalledWith({
        where: { event_id: 'N001' },
        data: { message: 'new message' },
      });
    });

    it('returns 404 when updating non-existent notification', async () => {
      db.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer())
        .patch('/notifications/N999')
        .send({ message: 'new message' })
        .expect(404);

      expect(db.update).not.toHaveBeenCalled();
    });
  });

  describe('DELETE /notifications/:id', () => {
    it('deletes a notification when found (200)', async () => {
      const existing: NotificationRow = {
        event_id: 'N001',
        event_type: 'Created',
        message: 'to delete',
      };
      db.findUnique.mockResolvedValue(existing);
      db.delete.mockResolvedValue(existing);

      const res = await request(app.getHttpServer())
        .delete('/notifications/N001')
        .expect(200);

      expect(res.body).toEqual(existing);
      expect(db.delete).toHaveBeenCalledWith({ where: { event_id: 'N001' } });
    });

    it('returns 404 when deleting non-existent notification', async () => {
      db.findUnique.mockResolvedValue(null);

      await request(app.getHttpServer())
        .delete('/notifications/N999')
        .expect(404);

      expect(db.delete).not.toHaveBeenCalled();
    });
  });
});
