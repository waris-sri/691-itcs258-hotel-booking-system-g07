import { Test, TestingModule } from '@nestjs/testing';
import { RoomsService } from './rooms.service';
import { PrismaService } from '../../prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { room_status } from '@prisma/client';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';

describe('RoomsService', () => {
  let service: RoomsService;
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
    name: 'Deluxe Suite',
    capacity: 2,
    price_per_night: 1500,
    description: 'A cozy suite with city view',
    image_url: 'http://example.com/image.jpg',
    is_active: true,
  };

  beforeEach(async () => {
    prisma = {
      room: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RoomsService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<RoomsService>(RoomsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createDto: CreateRoomDto = {
      name: 'Deluxe Suite',
      capacity: 2,
      price_per_night: 1500,
      description: 'A cozy suite with city view',
      image_url: 'http://example.com/image.jpg',
      is_active: true,
    };

    it('should successfully create a new room', async () => {
      prisma.room.create.mockResolvedValue(mockRoom);

      const result = await service.create(createDto);

      expect(prisma.room.create).toHaveBeenCalledWith({
        data: {
          name: createDto.name,
          capacity: createDto.capacity,
          price_per_night: createDto.price_per_night,
          description: createDto.description,
          image_url: createDto.image_url,
          is_active: createDto.is_active,
        },
      });
      expect(result).toEqual(mockRoom);
    });

    it('should throw BadRequestException when room creation fails with Error object', async () => {
      prisma.room.create.mockRejectedValue(
        new Error('Database unique constraint failed')
      );

      await expect(service.create(createDto)).rejects.toThrow(
        BadRequestException
      );
    });

    it('should throw BadRequestException with fallback message when non-Error thrown', async () => {
      prisma.room.create.mockRejectedValue('String error');

      await expect(service.create(createDto)).rejects.toThrow(
        BadRequestException
      );
    });
  });

  describe('findAll', () => {
    it('should return a list of rooms when no query is passed', async () => {
      const rooms = [mockRoom];
      prisma.room.findMany.mockResolvedValue(rooms);

      const result = await service.findAll();

      expect(prisma.room.findMany).toHaveBeenCalled();
      expect(result).toEqual(rooms);
    });

    it('should delegate to searchAvailableRooms when search filter query is passed', async () => {
      const rooms = [mockRoom];
      prisma.room.findMany.mockResolvedValue(rooms);

      const result = await service.findAll({ min_capacity: 2 });

      expect(prisma.room.findMany).toHaveBeenCalledWith({
        where: {
          is_active: true,
          capacity: { gte: 2 },
        },
        orderBy: { capacity: 'asc' },
      });
      expect(result).toEqual(rooms);
    });
  });

  describe('searchAvailableRooms', () => {
    const whereOf = () => prisma.room.findMany.mock.calls[0][0].where;

    it('returns only active rooms, ordered by capacity ascending', async () => {
      const rooms = [mockRoom];
      prisma.room.findMany.mockResolvedValue(rooms);

      const result = await service.searchAvailableRooms({});

      expect(result).toEqual(rooms);
      expect(prisma.room.findMany).toHaveBeenCalledTimes(1);
      expect(whereOf().is_active).toBe(true);
      expect(prisma.room.findMany.mock.calls[0][0].orderBy).toEqual({
        capacity: 'asc',
      });
    });

    it('filters by room name (case-insensitive substring)', async () => {
      prisma.room.findMany.mockResolvedValue([mockRoom]);
      await service.searchAvailableRooms({ name: 'Deluxe' });

      expect(whereOf().name).toEqual({
        contains: 'Deluxe',
        mode: 'insensitive',
      });
    });

    it('filters by capacity range', async () => {
      prisma.room.findMany.mockResolvedValue([mockRoom]);
      await service.searchAvailableRooms({ min_capacity: 2, max_capacity: 5 });

      expect(whereOf().capacity).toEqual({ gte: 2, lte: 5 });
    });

    it('filters by price per night range', async () => {
      prisma.room.findMany.mockResolvedValue([mockRoom]);
      await service.searchAvailableRooms({ min_price: 1000, max_price: 3000 });

      expect(whereOf().price_per_night).toEqual({ gte: 1000, lte: 3000 });
    });

    it('filters out rooms booked for overlapping dates', async () => {
      const checkIn = '2026-12-01T14:00:00.000Z';
      const checkOut = '2026-12-05T12:00:00.000Z';
      prisma.room.findMany.mockResolvedValue([mockRoom]);

      await service.searchAvailableRooms({
        check_in_datetime: checkIn,
        check_out_datetime: checkOut,
      });

      expect(whereOf().booking).toEqual({
        none: {
          status: {
            in: [room_status.Pending, room_status.Approved, room_status.Paid],
          },
          check_in_datetime: { lt: new Date(checkOut) },
          check_out_datetime: { gt: new Date(checkIn) },
        },
      });
    });

    it('does not let Cancelled bookings block a room', async () => {
      const checkIn = '2026-12-01T14:00:00.000Z';
      const checkOut = '2026-12-05T12:00:00.000Z';
      prisma.room.findMany.mockResolvedValue([mockRoom]);

      await service.searchAvailableRooms({
        check_in_datetime: checkIn,
        check_out_datetime: checkOut,
      });

      expect(whereOf().booking.none.status.in).not.toContain(
        room_status.Cancelled
      );
    });

    describe('validation errors', () => {
      it('throws BadRequestException when only check_in_datetime is provided', () => {
        expect(() =>
          service.searchAvailableRooms({
            check_in_datetime: '2026-12-01T14:00:00.000Z',
          })
        ).toThrow(
          'Both check_in_datetime and check_out_datetime must be provided together.'
        );
        expect(prisma.room.findMany).not.toHaveBeenCalled();
      });

      it('throws BadRequestException when only check_out_datetime is provided', () => {
        expect(() =>
          service.searchAvailableRooms({
            check_out_datetime: '2026-12-05T12:00:00.000Z',
          })
        ).toThrow(
          'Both check_in_datetime and check_out_datetime must be provided together.'
        );
        expect(prisma.room.findMany).not.toHaveBeenCalled();
      });

      it('throws BadRequestException when check_out is before check_in', () => {
        expect(() =>
          service.searchAvailableRooms({
            check_in_datetime: '2026-12-05T12:00:00.000Z',
            check_out_datetime: '2026-12-01T14:00:00.000Z',
          })
        ).toThrow('check_out_datetime must be after check_in_datetime.');
        expect(prisma.room.findMany).not.toHaveBeenCalled();
      });

      it('throws BadRequestException when check_out equals check_in', () => {
        const same = '2026-12-01T14:00:00.000Z';
        expect(() =>
          service.searchAvailableRooms({
            check_in_datetime: same,
            check_out_datetime: same,
          })
        ).toThrow('check_out_datetime must be after check_in_datetime.');
        expect(prisma.room.findMany).not.toHaveBeenCalled();
      });

      it('throws BadRequestException when min_capacity > max_capacity', () => {
        expect(() =>
          service.searchAvailableRooms({ min_capacity: 10, max_capacity: 2 })
        ).toThrow('min_capacity cannot be greater than max_capacity.');
        expect(prisma.room.findMany).not.toHaveBeenCalled();
      });

      it('throws BadRequestException when min_price > max_price', () => {
        expect(() =>
          service.searchAvailableRooms({ min_price: 5000, max_price: 2000 })
        ).toThrow('min_price cannot be greater than max_price.');
        expect(prisma.room.findMany).not.toHaveBeenCalled();
      });

      it('throws BadRequestException for invalid date string format', () => {
        expect(() =>
          service.searchAvailableRooms({
            check_in_datetime: 'not-a-date',
            check_out_datetime: 'also-not-a-date',
          })
        ).toThrow(
          'check_in_datetime and check_out_datetime must be valid ISO date strings.'
        );
        expect(prisma.room.findMany).not.toHaveBeenCalled();
      });
    });
  });

  describe('findOne', () => {
    it('should return a room when found', async () => {
      prisma.room.findUnique.mockResolvedValue(mockRoom);

      const result = await service.findOne('R001');

      expect(prisma.room.findUnique).toHaveBeenCalledWith({
        where: { room_id: 'R001' },
      });
      expect(result).toEqual(mockRoom);
    });

    it('should throw NotFoundException when room is not found', async () => {
      prisma.room.findUnique.mockResolvedValue(null);

      await expect(service.findOne('R999')).rejects.toThrow(NotFoundException);
      await expect(service.findOne('R999')).rejects.toThrow('Room Not Found');
    });
  });

  describe('remove', () => {
    it('should delete and return the room', async () => {
      prisma.room.delete.mockResolvedValue(mockRoom);

      const result = await service.remove('R001');

      expect(prisma.room.delete).toHaveBeenCalledWith({
        where: { room_id: 'R001' },
      });
      expect(result).toEqual(mockRoom);
    });

    it('should throw NotFoundException when room does not exist (P2025 error)', async () => {
      prisma.room.delete.mockRejectedValue({ code: 'P2025' });

      await expect(service.remove('R999')).rejects.toThrow(NotFoundException);
      await expect(service.remove('R999')).rejects.toThrow(
        'Room with ID R999 not found'
      );
    });

    it('should rethrow unknown errors', async () => {
      const dbError = new Error('Database connection failed');
      prisma.room.delete.mockRejectedValue(dbError);

      await expect(service.remove('R001')).rejects.toThrow(
        'Database connection failed'
      );
    });
  });

  describe('update', () => {
    const updateDto: UpdateRoomDto = {
      name: 'Deluxe Suite Updated',
      capacity: 3,
      price_per_night: 2000,
      description: 'Updated description',
      image_url: 'http://example.com/updated.jpg',
      is_active: true,
    };

    it('should update and return the updated room', async () => {
      const updatedRoom = { ...mockRoom, ...updateDto };
      prisma.room.update.mockResolvedValue(updatedRoom);

      const result = await service.update('R001', updateDto);

      expect(prisma.room.update).toHaveBeenCalledWith({
        where: { room_id: 'R001' },
        data: {
          name: updateDto.name,
          capacity: updateDto.capacity,
          price_per_night: updateDto.price_per_night,
          description: updateDto.description,
          image_url: updateDto.image_url,
          is_active: updateDto.is_active,
        },
      });
      expect(result).toEqual(updatedRoom);
    });

    it('should throw NotFoundException when updating non-existent room (P2025 error)', async () => {
      prisma.room.update.mockRejectedValue({ code: 'P2025' });

      await expect(service.update('R999', updateDto)).rejects.toThrow(
        NotFoundException
      );
      await expect(service.update('R999', updateDto)).rejects.toThrow(
        'Room with ID R999 not found'
      );
    });

    it('should rethrow unknown error on update', async () => {
      const error = new Error('Unexpected DB error');
      prisma.room.update.mockRejectedValue(error);

      await expect(service.update('R001', updateDto)).rejects.toThrow(
        'Unexpected DB error'
      );
    });
  });

  describe('findActive', () => {
    it('should return active rooms', async () => {
      prisma.room.findMany.mockResolvedValue([mockRoom]);

      const result = await service.findActive();

      expect(prisma.room.findMany).toHaveBeenCalledWith({
        where: { is_active: true },
      });
      expect(result).toEqual([mockRoom]);
    });

    it('should throw NotFoundException when no active rooms found', async () => {
      prisma.room.findMany.mockResolvedValue([]);

      await expect(service.findActive()).rejects.toThrow(NotFoundException);
      await expect(service.findActive()).rejects.toThrow(
        'No active room available'
      );
    });
  });

  describe('deactivate', () => {
    it('should deactivate a room', async () => {
      const deactivated = { ...mockRoom, is_active: false };
      prisma.room.update.mockResolvedValue(deactivated);

      const result = await service.deactivate('R001');

      expect(prisma.room.update).toHaveBeenCalledWith({
        where: { room_id: 'R001' },
        data: { is_active: false },
      });
      expect(result).toEqual(deactivated);
    });

    it('should throw NotFoundException when deactivating missing room', async () => {
      prisma.room.update.mockRejectedValue({ code: 'P2025' });

      await expect(service.deactivate('R999')).rejects.toThrow(
        NotFoundException
      );
    });
  });

  describe('activate', () => {
    it('should activate a room with is_active: true', async () => {
      const activated = { ...mockRoom, is_active: true };
      prisma.room.update.mockResolvedValue(activated);

      const result = await service.activate('R001');

      expect(prisma.room.update).toHaveBeenCalledWith({
        where: { room_id: 'R001' },
        data: { is_active: true },
      });
      expect(result).toEqual(activated);
    });

    it('should throw NotFoundException when activating missing room', async () => {
      prisma.room.update.mockRejectedValue({ code: 'P2025' });

      await expect(service.activate('R999')).rejects.toThrow(NotFoundException);
    });
  });
});
