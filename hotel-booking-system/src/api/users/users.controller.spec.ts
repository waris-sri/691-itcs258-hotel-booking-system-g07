import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { JwtAuthGuard } from '../../auth/guards/jwt.auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { user_type } from '@prisma/client';
import { UpdateUserDto } from './dto/update-user.dto';

describe('UsersController', () => {
  let controller: UsersController;
  let service: UsersService;

  const mockUsersService = {
    register: jest.fn(),
    login: jest.fn(),
    findAll: jest.fn(),
    findAdmin: jest.fn(),
    findProfile: jest.fn(),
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
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .overrideInterceptor(CacheInterceptor)
      .useValue({ intercept: (_ctx, next) => next.handle() })
      .compile();

    controller = module.get<UsersController>(UsersController);
    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('register', () => {
    it('should call usersService.register', () => {
      controller.register();
      expect(service.register).toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should call usersService.login', () => {
      controller.login();
      expect(service.login).toHaveBeenCalled();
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

  describe('findProfile', () => {
    it('should return user profile from request user', async () => {
      const req = { user: { user_id: 'U001' } };
      mockUsersService.findProfile.mockResolvedValue(mockUser);

      const result = await controller.findProfile(req);

      expect(service.findProfile).toHaveBeenCalledWith('U001');
      expect(result).toEqual(mockUser);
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
    it('should call usersService.update and return redirect object', async () => {
      const updateDto: UpdateUserDto = { name: 'Updated Name' };
      mockUsersService.update.mockResolvedValue(undefined);

      const result = await controller.update('U001', updateDto);

      expect(service.update).toHaveBeenCalledWith('U001');
      expect(result).toEqual({
        url: '/auth/update/U001',
        statusCode: 307,
      });
    });
  });

  describe('remove', () => {
    it('should call usersService.remove', async () => {
      mockUsersService.remove.mockResolvedValue(mockUser);

      const result = await controller.remove('U001');

      expect(service.remove).toHaveBeenCalledWith('U001');
      expect(result).toEqual(mockUser);
    });
  });
});
