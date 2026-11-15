import { NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PrismaService } from '../../prisma/prisma.service';
import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  let service: NotificationsService;

  const prismaMock = {
    notification_event: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const moduleRef = await Test.createTestingModule({
      providers: [
        NotificationsService,
        { provide: PrismaService, useValue: prismaMock },
      ],
    }).compile();
    service = moduleRef.get(NotificationsService);
  });

  describe('record', () => {
    it('creates an event linked to the booking', async () => {
      prismaMock.notification_event.create.mockResolvedValue({ event_id: 'N001' });

      await service.record(prismaMock, 'Created', { booking_id: 'B001', user_id: 'U001' });

      expect(prismaMock.notification_event.create).toHaveBeenCalledWith({
        data: {
          event_type: 'Created',
          message: 'Booking B001 has been created.',
          booking_id: 'B001',
          user_id: 'U001',
        },
      });
    });

    it('does not link the booking when linkBooking is false (cancelled bookings)', async () => {
      prismaMock.notification_event.create.mockResolvedValue({});

      await service.record(prismaMock, 'Cancelled', { booking_id: 'B001' }, false);

      expect(prismaMock.notification_event.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          event_type: 'Cancelled',
          booking_id: null,
          user_id: null,
        }),
      });
    });

    it('falls back to this.prisma when no client is passed', async () => {
      prismaMock.notification_event.create.mockResolvedValue({});

      await service.record(null, 'Created', { booking_id: 'B002' });

      expect(prismaMock.notification_event.create).toHaveBeenCalledTimes(1);
    });
  });

  describe('create', () => {
    it('should create a notification event', async () => {
      const dto = {
        event_type: 'Created' as const,
        message: 'Booking created',
        user_id: 'U001',
      };
      const expectedResult = {
        event_id: 'N001',
        ...dto,
        created_at: new Date(),
      };

      mockPrismaService.notification_event.create.mockResolvedValue(
        expectedResult
      );

      const result = await service.create(dto);
      expect(result).toEqual(expectedResult);
      expect(mockPrismaService.notification_event.create).toHaveBeenCalledWith({
        data: dto,
      });
    });
  });

  describe('findAll', () => {
    it('should return all notification events', async () => {
      const expectedResult = [
        { event_id: 'N001', message: 'Test notification' },
      ];
      mockPrismaService.notification_event.findMany.mockResolvedValue(
        expectedResult
      );

      const result = await service.findAll();

      expect(prismaMock.notification_event.findMany).toHaveBeenCalledWith({
        orderBy: { created_at: 'desc' },
      });
      expect(result).toHaveLength(2);
    });
  });

  describe('findOne', () => {
    it('should return a notification event if found', async () => {
      const expectedResult = { event_id: 'N001', message: 'Test notification' };
      mockPrismaService.notification_event.findUnique.mockResolvedValue(
        expectedResult
      );

      await expect(service.findOne('N001')).resolves.toEqual({ event_id: 'N001' });
      expect(prismaMock.notification_event.findUnique).toHaveBeenCalledWith({
        where: { event_id: 'N001' },
      });
    });

    it('throws NotFoundException when it does not exist', async () => {
      prismaMock.notification_event.findUnique.mockResolvedValue(null);

      await expect(service.findOne('NOPE')).rejects.toThrow(NotFoundException);
      await expect(service.findOne('NOPE')).rejects.toThrow('Notification event with ID "NOPE" not found');
    });
  });

  describe('update', () => {
    it('updates an existing notification', async () => {
      prismaMock.notification_event.findUnique.mockResolvedValue({ event_id: 'N001' });
      prismaMock.notification_event.update.mockResolvedValue({ event_id: 'N001', message: 'new' });

      mockPrismaService.notification_event.findUnique.mockResolvedValue(
        existing
      );
      mockPrismaService.notification_event.update.mockResolvedValue(updated);

      expect(prismaMock.notification_event.update).toHaveBeenCalledWith({
        where: { event_id: 'N001' },
        data: { message: 'new' },
      });
      expect(result).toEqual({ event_id: 'N001', message: 'new' });
    });

    it('throws NotFoundException and does not update when the id is missing', async () => {
      prismaMock.notification_event.findUnique.mockResolvedValue(null);

      await expect(service.update('NOPE', { message: 'x' })).rejects.toThrow(NotFoundException);
      expect(prismaMock.notification_event.update).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('deletes an existing notification', async () => {
      prismaMock.notification_event.findUnique.mockResolvedValue({ event_id: 'N001' });
      prismaMock.notification_event.delete.mockResolvedValue({ event_id: 'N001' });

      await service.remove('N001');

      expect(prismaMock.notification_event.delete).toHaveBeenCalledWith({
        where: { event_id: 'N001' },
      });
    });

      mockPrismaService.notification_event.findUnique.mockResolvedValue(
        existing
      );
      mockPrismaService.notification_event.delete.mockResolvedValue(existing);

      await expect(service.remove('NOPE')).rejects.toThrow(NotFoundException);
      expect(prismaMock.notification_event.delete).not.toHaveBeenCalled();
    });
  });
});
