import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from '../../prisma/prisma.service';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { user_type } from '@prisma/client';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: {
    users: {
      create: jest.Mock;
      findMany: jest.Mock;
      findUnique: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
  };

  const mockUser = {
    user_id: 'U001',
    name: 'John Doe',
    email: 'john@example.com',
    password: 'hashedPassword',
    role: user_type.Regular,
    create_at: new Date(),
  };

  const mockAdminUser = {
    user_id: 'U002',
    name: 'Admin User',
    email: 'admin@example.com',
    password: 'hashedAdminPassword',
    role: user_type.Admin,
    create_at: new Date(),
  };

  beforeEach(async () => {
    prisma = {
      users: {
        create: jest.fn(),
        findMany: jest.fn(),
        findUnique: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    const createDto: CreateUserDto = {
      name: 'John Doe',
      email: 'john@example.com',
      password: 'password123',
      role: user_type.Regular,
    };

    it('should create and return a new user', async () => {
      prisma.users.create.mockResolvedValue(mockUser);

      const result = await service.create(createDto);

      expect(prisma.users.create).toHaveBeenCalledWith({
        data: {
          name: createDto.name,
          email: createDto.email,
          password: createDto.password,
          role: createDto.role,
        },
      });
      expect(result).toEqual(mockUser);
    });

    it('should throw BadRequestException when creation fails', async () => {
      prisma.users.create.mockRejectedValue(new Error('Email already exists'));

      await expect(service.create(createDto)).rejects.toThrow(BadRequestException);
    });
  });

  describe('findAll', () => {
    it('should return a list of users', async () => {
      const users = [mockUser, mockAdminUser];
      prisma.users.findMany.mockResolvedValue(users);

      const result = await service.findAll();

      expect(prisma.users.findMany).toHaveBeenCalled();
      expect(result).toEqual(users);
    });
  });

  describe('findAdmin', () => {
    it('should return admin users when found', async () => {
      const adminUsers = [mockAdminUser];
      prisma.users.findMany.mockResolvedValue(adminUsers);

      const result = await service.findAdmin();

      expect(prisma.users.findMany).toHaveBeenCalledWith({
        where: { role: 'Admin' },
      });
      expect(result).toEqual(adminUsers);
    });

    it('should throw NotFoundException when no admin users exist', async () => {
      prisma.users.findMany.mockResolvedValue([]);

      await expect(service.findAdmin()).rejects.toThrow(NotFoundException);
      await expect(service.findAdmin()).rejects.toThrow('Admin Users Not Found');
    });
  });

  describe('checkUser', () => {
    it('should return user without password when found', async () => {
      const { password, ...userWithoutPassword } = mockUser;
      prisma.users.findUnique.mockResolvedValue(userWithoutPassword);

      const result = await service.checkUser('U001');

      expect(prisma.users.findUnique).toHaveBeenCalledWith({
        where: { user_id: 'U001' },
        omit: { password: true },
      });
      expect(result).toEqual(userWithoutPassword);
    });

    it('should throw NotFoundException when user not found in checkUser', async () => {
      prisma.users.findUnique.mockResolvedValue(null);

      await expect(service.checkUser('U999')).rejects.toThrow(NotFoundException);
      await expect(service.checkUser('U999')).rejects.toThrow('User Not Found');
    });
  });

  describe('findOne', () => {
    it('should return user when found', async () => {
      prisma.users.findUnique.mockResolvedValue(mockUser);

      const result = await service.findOne('U001');

      expect(prisma.users.findUnique).toHaveBeenCalledWith({
        where: { user_id: 'U001' },
      });
      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException when user not found', async () => {
      prisma.users.findUnique.mockResolvedValue(null);

      await expect(service.findOne('U999')).rejects.toThrow(NotFoundException);
      await expect(service.findOne('U999')).rejects.toThrow('User Not Found');
    });
  });

  describe('remove', () => {
    it('should successfully remove user', async () => {
      prisma.users.delete.mockResolvedValue(mockUser);

      const result = await service.remove('U001');

      expect(prisma.users.delete).toHaveBeenCalledWith({
        where: { user_id: 'U001' },
      });
      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException when user to remove does not exist (P2025 error)', async () => {
      prisma.users.delete.mockRejectedValue({ code: 'P2025' });

      await expect(service.remove('U999')).rejects.toThrow(NotFoundException);
      await expect(service.remove('U999')).rejects.toThrow('User with ID U999 not found');
    });

    it('should rethrow unknown database error', async () => {
      const dbError = new Error('Database connection failed');
      prisma.users.delete.mockRejectedValue(dbError);

      await expect(service.remove('U001')).rejects.toThrow('Database connection failed');
    });
  });

  describe('update', () => {
    const updateDto: UpdateUserDto = {
      name: 'John Updated',
      email: 'john.updated@example.com',
    };

    it('should successfully update user', async () => {
      const updatedUser = { ...mockUser, ...updateDto };
      prisma.users.update.mockResolvedValue(updatedUser);

      const result = await service.update('U001', updateDto);

      expect(prisma.users.update).toHaveBeenCalledWith({
        where: { user_id: 'U001' },
        data: {
          name: updateDto.name,
          email: updateDto.email,
          password: undefined,
          role: undefined,
        },
      });
      expect(result).toEqual(updatedUser);
    });

    it('should throw NotFoundException when updating non-existent user (P2025 error)', async () => {
      prisma.users.update.mockRejectedValue({ code: 'P2025' });

      await expect(service.update('U999', updateDto)).rejects.toThrow(NotFoundException);
      await expect(service.update('U999', updateDto)).rejects.toThrow(
        'User with ID U999 not found',
      );
    });

    it('should rethrow unknown error during update', async () => {
      prisma.users.update.mockRejectedValue(new Error('Update failed'));

      await expect(service.update('U001', updateDto)).rejects.toThrow('Update failed');
    });
  });
});
