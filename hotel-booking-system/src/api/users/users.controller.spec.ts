import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { user_type } from '@prisma/client';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

describe('UsersController', () => {
  let controller: UsersController;
  let service: UsersService;

  const mockUsersService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findAdmin: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
  };

  const mockUser = {
    user_id: 'U001',
    name: 'Test User',
    email: 'test@example.com',
    role: user_type.Regular,
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    }).compile();

    controller = module.get<UsersController>(UsersController);
    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should create and return a new user', async () => {
      const createDto: CreateUserDto = {
        name: 'Test User',
        email: 'test@example.com',
        password: 'password123',
        role: user_type.Regular,
      };

      mockUsersService.create.mockResolvedValue(mockUser);

      const result = await controller.create(createDto);

      expect(service.create).toHaveBeenCalledWith(createDto);
      expect(result).toEqual(mockUser);
    });
  });

  describe('findAll', () => {
    it('should return all users', async () => {
      const users = [mockUser];
      mockUsersService.findAll.mockResolvedValue(users);

      const result = await controller.findAll();

      expect(service.findAll).toHaveBeenCalled();
      expect(result).toEqual(users);
    });
  });

  describe('findAdmin', () => {
    it('should return admin users', async () => {
      const adminUsers = [{ ...mockUser, role: user_type.Admin }];
      mockUsersService.findAdmin.mockResolvedValue(adminUsers);

      const result = await controller.findAdmin();

      expect(service.findAdmin).toHaveBeenCalled();
      expect(result).toEqual(adminUsers);
    });
  });

  describe('findOne', () => {
    it('should return user by id', async () => {
      mockUsersService.findOne.mockResolvedValue(mockUser);

      const result = await controller.findOne('U001');

      expect(service.findOne).toHaveBeenCalledWith('U001');
      expect(result).toEqual(mockUser);
    });
  });

  describe('update', () => {
    it('should call usersService.update and return updated user', async () => {
      const updateDto: UpdateUserDto = { name: 'Updated Name' };
      const updatedUser = { ...mockUser, name: 'Updated Name' };
      mockUsersService.update.mockResolvedValue(updatedUser);

      const result = await controller.update('U001', updateDto);

      expect(service.update).toHaveBeenCalledWith('U001', updateDto);
      expect(result).toEqual(updatedUser);
    });
  });

  describe('remove', () => {
    it('should call usersService.remove and return deleted user', async () => {
      mockUsersService.remove.mockResolvedValue(mockUser);

      const result = await controller.remove('U001');

      expect(service.remove).toHaveBeenCalledWith('U001');
      expect(result).toEqual(mockUser);
    });
  });
});
