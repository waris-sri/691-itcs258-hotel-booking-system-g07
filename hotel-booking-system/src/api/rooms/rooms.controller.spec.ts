import { Test, TestingModule } from '@nestjs/testing';
import { RoomsController } from './rooms.controller';
import { RoomsService } from './rooms.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { SearchRoomsQueryDto } from './dto/search-rooms-query.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt.auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { CacheInterceptor } from '@nestjs/cache-manager';

describe('RoomsController', () => {
  let controller: RoomsController;
  let service: RoomsService;

  const mockRoomsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    searchAvailableRooms: jest.fn(),
    findActive: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    deactivate: jest.fn(),
    activate: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [RoomsController],
      providers: [
        {
          provide: RoomsService,
          useValue: mockRoomsService,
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

    controller = module.get<RoomsController>(RoomsController);
    service = module.get<RoomsService>(RoomsService);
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

      mockRoomsService.create.mockResolvedValue(expectedResult);

      const result = await controller.create(createRoomDto);

      expect(service.create).toHaveBeenCalledWith(createRoomDto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findAll', () => {
    it('should return an array of rooms without query', async () => {
      const expectedResult = [{ room_id: 'R001', name: 'Test Room' }];

      mockRoomsService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll();

      expect(service.findAll).toHaveBeenCalledWith(undefined);
      expect(result).toEqual(expectedResult);
    });

    it('should pass query dto to service.findAll when query parameters exist', async () => {
      const query: SearchRoomsQueryDto = { name: 'Deluxe', min_capacity: 2 };
      const expectedResult = [{ room_id: 'R001', name: 'Deluxe Room' }];

      mockRoomsService.findAll.mockResolvedValue(expectedResult);

      const result = await controller.findAll(query);

      expect(service.findAll).toHaveBeenCalledWith(query);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('search', () => {
    it('should search available rooms via search endpoint', async () => {
      const query: SearchRoomsQueryDto = {
        name: 'Deluxe',
        min_capacity: 2,
        max_price: 3000,
      };
      const expectedResult = [{ room_id: 'R001', name: 'Deluxe Suite' }];

      mockRoomsService.searchAvailableRooms.mockResolvedValue(expectedResult);

      const result = await controller.search(query);

      expect(service.searchAvailableRooms).toHaveBeenCalledWith(query);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findActive', () => {
    it('should return active rooms', async () => {
      const expectedResult = [
        { room_id: 'R001', name: 'Active Room', is_active: true },
      ];

      mockRoomsService.findActive.mockResolvedValue(expectedResult);

      const result = await controller.findActive();

      expect(service.findActive).toHaveBeenCalled();
      expect(result).toEqual(expectedResult);
    });
  });

  describe('findOne', () => {
    it('should return a single room by id', async () => {
      const id = 'R001';
      const expectedResult = { room_id: id, name: 'Test Room' };

      mockRoomsService.findOne.mockResolvedValue(expectedResult);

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

      mockRoomsService.update.mockResolvedValue(expectedResult);

      const result = await controller.update(id, updateRoomDto);

      expect(service.update).toHaveBeenCalledWith(id, updateRoomDto);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('remove', () => {
    it('should remove a room', async () => {
      const id = 'R001';
      const expectedResult = { room_id: id, name: 'Deleted Room' };

      mockRoomsService.remove.mockResolvedValue(expectedResult);

      const result = await controller.remove(id);

      expect(service.remove).toHaveBeenCalledWith(id);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('deactivate', () => {
    it('should deactivate a room', async () => {
      const id = 'R001';
      const expectedResult = { room_id: id, name: 'Room', is_active: false };

      mockRoomsService.deactivate.mockResolvedValue(expectedResult);

      const result = await controller.deactivate(id);

      expect(service.deactivate).toHaveBeenCalledWith(id);
      expect(result).toEqual(expectedResult);
    });
  });

  describe('activate', () => {
    it('should activate a room', async () => {
      const id = 'R001';
      const expectedResult = { room_id: id, name: 'Room', is_active: true };

      mockRoomsService.activate.mockResolvedValue(expectedResult);

      const result = await controller.activate(id);

      expect(service.activate).toHaveBeenCalledWith(id);
      expect(result).toEqual(expectedResult);
    });
  });
});
