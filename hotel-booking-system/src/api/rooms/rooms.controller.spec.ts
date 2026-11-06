import { Test, TestingModule } from '@nestjs/testing';
import { RoomController } from './rooms.controller';
import { RoomService } from './rooms.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';

describe('RoomController', () => {
  let controller: RoomController;
  let service: RoomService;

  const mockRoomService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RoomController],
      providers: [
        {
          provide: RoomService,
          useValue: mockRoomService,
        },
      ],
    }).compile();

    controller = module.get<RoomController>(RoomController);
    service = module.get<RoomService>(RoomService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create a new room', async () => {
      const createRoomDto: CreateRoomDto = {
        name: 'Deluxe Room',
        capacity: 2,
        price_per_night: 2000,
        description: 'Nice view',
        image_url: 'http://example.com/deluxe.jpg',
        is_active: true,
      };
      const expectedResult = { room_id: 'R001', ...createRoomDto };

      mockRoomService.create.mockResolvedValue(expectedResult);

      const result = await controller.create(createRoomDto);

      expect(service.create).toHaveBeenCalledWith(createRoomDto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findAll', () => {
    it('should return an array of rooms', async () => {
      const expectedResult = [{ room_id: 'R001', name: 'Test Room' }];

      mockRoomService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll();

      expect(service.findAll).toHaveBeenCalled();
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findOne', () => {
    it('should return a single room by id', async () => {
      const id = 'R001';
      const expectedResult = { room_id: id, name: 'Test Room' };

      mockRoomService.findOne.mockResolvedValue(expectedResult);

      const result = await controller.findOne(id);

      expect(service.findOne).toHaveBeenCalledWith(id);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('update', () => {
    it('should update a room', async () => {
      const id = 'R001';
      const updateRoomDto: UpdateRoomDto = { name: 'Updated Room' };
      const expectedResult = { room_id: id, ...updateRoomDto };

      mockRoomService.update.mockResolvedValue(expectedResult);

      const result = await controller.update(id, updateRoomDto);

      expect(service.update).toHaveBeenCalledWith(id, updateRoomDto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('remove', () => {
    it('should remove a room', async () => {
      const id = 'R001';
      const expectedResult = { room_id: id, name: 'Deleted Room' };

      mockRoomService.remove.mockResolvedValue(expectedResult);

      const result = await controller.remove(id);

      expect(service.remove).toHaveBeenCalledWith(id);
      expect(result).toEqual(expectedResult);
    });
  });
});
