import { Test, TestingModule } from '@nestjs/testing';
import { RoomService } from './room.service';
import { PrismaService } from '../../prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';

describe('RoomService', () => {
  let service: RoomService;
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
        RoomService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<RoomService>(RoomService);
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
      prisma.room.create.mockRejectedValue(new Error('Database unique constraint failed'));

      await expect(service.create(createDto)).rejects.toThrow(BadRequestException);
    });

    it('should throw BadRequestException with fallback message when non-Error thrown', async () => {
      prisma.room.create.mockRejectedValue('String error');

      await expect(service.create(createDto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('findAll', () => {
    it('should return a list of rooms', async () => {
      const rooms = [mockRoom];
      prisma.room.findMany.mockResolvedValue(rooms);

      const result = await service.findAll();

      expect(prisma.room.findMany).toHaveBeenCalled();
      expect(result).toEqual(rooms);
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
      await expect(service.remove('R999')).rejects.toThrow('Room with ID R999 not found');
    });

    it('should rethrow unknown errors', async () => {
      const dbError = new Error('Database connection failed');
      prisma.room.delete.mockRejectedValue(dbError);

      await expect(service.remove('R001')).rejects.toThrow('Database connection failed');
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

      await expect(service.update('R999', updateDto)).rejects.toThrow(NotFoundException);
      await expect(service.update('R999', updateDto)).rejects.toThrow(
        'Room with ID R999 not found',
      );
    });

    it('should rethrow unknown error on update', async () => {
      const error = new Error('Unexpected DB error');
      prisma.room.update.mockRejectedValue(error);

      await expect(service.update('R001', updateDto)).rejects.toThrow('Unexpected DB error');
    });
  });

  describe('findActive', () => {
    it('should return active rooms', async () => {
      const activeRooms = [mockRoom];
      prisma.room.findMany.mockResolvedValue(activeRooms);

      const result = await service.findActive();

      expect(prisma.room.findMany).toHaveBeenCalledWith({
        where: { is_active: true },
      });
      expect(result).toEqual(activeRooms);
    });

    it('should throw NotFoundException if findMany returns falsy', async () => {
      prisma.room.findMany.mockResolvedValue(null);

      await expect(service.findActive()).rejects.toThrow(NotFoundException);
      await expect(service.findActive()).rejects.toThrow('No active room available');
    });
  });

  describe('deactivate', () => {
    it('should deactivate a room', async () => {
      const deactivatedRoom = { ...mockRoom, is_active: false };
      prisma.room.update.mockResolvedValue(deactivatedRoom);

      const result = await service.deactivate('R001');

      expect(prisma.room.update).toHaveBeenCalledWith({
        where: { room_id: 'R001' },
        data: { is_active: false },
      });
      expect(result).toEqual(deactivatedRoom);
    });

    it('should throw NotFoundException when deactivating non-existent room (P2025 error)', async () => {
      prisma.room.update.mockRejectedValue({ code: 'P2025' });

      await expect(service.deactivate('R999')).rejects.toThrow(NotFoundException);
      await expect(service.deactivate('R999')).rejects.toThrow('Room with ID R999 not found');
    });

    it('should rethrow generic errors during deactivate', async () => {
      prisma.room.update.mockRejectedValue(new Error('Deactivate failed'));

      await expect(service.deactivate('R001')).rejects.toThrow('Deactivate failed');
    });
  });

  describe('activate', () => {
    it('should activate a room', async () => {
      const activatedRoom = { ...mockRoom, is_active: true };
      prisma.room.update.mockResolvedValue(activatedRoom);

      const result = await service.activate('R001');

      expect(prisma.room.update).toHaveBeenCalledWith({
        where: { room_id: 'R001' },
        data: { is_active: false },
      });
      expect(result).toEqual(activatedRoom);
    });

    it('should throw NotFoundException when activating non-existent room (P2025 error)', async () => {
      prisma.room.update.mockRejectedValue({ code: 'P2025' });

      await expect(service.activate('R999')).rejects.toThrow(NotFoundException);
      await expect(service.activate('R999')).rejects.toThrow('Room with ID R999 not found');
    });

    it('should rethrow generic errors during activate', async () => {
      prisma.room.update.mockRejectedValue(new Error('Activate failed'));

      await expect(service.activate('R001')).rejects.toThrow('Activate failed');
    });
  });
});
