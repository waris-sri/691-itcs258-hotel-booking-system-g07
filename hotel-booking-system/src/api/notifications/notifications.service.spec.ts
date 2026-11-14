import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { NotificationsService } from './notifications.service';
import { PrismaService } from '../../prisma/prisma.service';

describe('NotificationsService', () => {
  let service: NotificationsService;
  let prisma: PrismaService;

  const mockPrismaService = {
    notification_event: {
      create: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        NotificationsService,
        {
          provide: PrismaService,
          useValue: mockPrismaService,
        },
      ],
    }).compile();

    service = module.get<NotificationsService>(NotificationsService);
    prisma = module.get<PrismaService>(PrismaService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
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
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findOne', () => {
    it('should return a notification event if found', async () => {
      const expectedResult = { event_id: 'N001', message: 'Test notification' };
      mockPrismaService.notification_event.findUnique.mockResolvedValue(
        expectedResult
      );

      const result = await service.findOne('N001');
      expect(result).toEqual(expectedResult);
    });

    it('should throw NotFoundException if notification event is not found', async () => {
      mockPrismaService.notification_event.findUnique.mockResolvedValue(null);

      await expect(service.findOne('99')).rejects.toThrow(NotFoundException);
    });
  });

  describe('update', () => {
    it('should update a notification event', async () => {
      const existing = { event_id: 'N001', message: 'Old message' };
      const updateDto = { message: 'Updated message' };
      const updated = { ...existing, ...updateDto };

      mockPrismaService.notification_event.findUnique.mockResolvedValue(
        existing
      );
      mockPrismaService.notification_event.update.mockResolvedValue(updated);

      const result = await service.update('N001', updateDto);
      expect(result).toEqual(updated);
    });
  });

  describe('remove', () => {
    it('should delete a notification event', async () => {
      const existing = { event_id: 'N001', message: 'Test notification' };

      mockPrismaService.notification_event.findUnique.mockResolvedValue(
        existing
      );
      mockPrismaService.notification_event.delete.mockResolvedValue(existing);

      const result = await service.remove('N001');
      expect(result).toEqual(existing);
    });
  });
});
