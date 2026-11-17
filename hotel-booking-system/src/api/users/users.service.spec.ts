import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';
import { user_type } from '@prisma/client';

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

  describe('register', () => {
    it('should execute register without error', () => {
      expect(() => service.register()).not.toThrow();
    });
  });

  describe('login', () => {
    it('should execute login without error', () => {
      expect(() => service.login()).not.toThrow();
    });
  });

  describe('logout', () => {
    it('should execute logout without error', () => {
      expect(() => service.logout()).not.toThrow();
    });
  });

  describe('findAll', () => {
    it('should return all users without password', async () => {
      const mockUsers = [mockUser, mockAdminUser];
      prisma.users.findMany.mockResolvedValue(mockUsers);

      const result = await service.findAll();

      expect(prisma.users.findMany).toHaveBeenCalledWith({
        omit: {
          password: true,
        },
      });
      expect(result).toEqual(mockUsers);
    });
  });

  describe('findAdmin', () => {
    it('should return all admin users', async () => {
      prisma.users.findMany.mockResolvedValue([mockAdminUser]);

      const result = await service.findAdmin();

      expect(prisma.users.findMany).toHaveBeenCalledWith({
        where: { role: 'Admin' },
        omit: {
          password: true,
        },
      });
      expect(result).toEqual([mockAdminUser]);
    });

    it('should throw NotFoundException when no admin users found', async () => {
      prisma.users.findMany.mockResolvedValue([]);

      await expect(service.findAdmin()).rejects.toThrow(NotFoundException);
      await expect(service.findAdmin()).rejects.toThrow(
        'Admin Users Not Found'
      );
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

      await expect(service.checkUser('U999')).rejects.toThrow(
        NotFoundException
      );
      await expect(service.checkUser('U999')).rejects.toThrow('User Not Found');
    });
  });

  describe('findOne', () => {
    it('should return user when found', async () => {
      const { password, ...userWithoutPassword } = mockUser;
      prisma.users.findUnique.mockResolvedValue(userWithoutPassword);

      const result = await service.findOne('U001');

      expect(prisma.users.findUnique).toHaveBeenCalledWith({
        where: { user_id: 'U001' },
        omit: { password: true },
      });
      expect(result).toEqual(userWithoutPassword);
    });

    it('should throw NotFoundException when user not found', async () => {
      prisma.users.findUnique.mockResolvedValue(null);

      await expect(service.findOne('U999')).rejects.toThrow(NotFoundException);
      await expect(service.findOne('U999')).rejects.toThrow('User Not Found');
    });
  });

  describe('findProfile', () => {
    it('should return user profile by id', async () => {
      const { password, ...userWithoutPassword } = mockUser;
      prisma.users.findUnique.mockResolvedValue(userWithoutPassword);

      const result = await service.findProfile('U001');

      expect(prisma.users.findUnique).toHaveBeenCalledWith({
        where: { user_id: 'U001' },
        omit: { password: true },
      });
      expect(result).toEqual(userWithoutPassword);
    });
  });

  describe('remove', () => {
    it('should delete user and return deleted user without password', async () => {
      const { password, ...userWithoutPassword } = mockUser;
      prisma.users.delete.mockResolvedValue(userWithoutPassword);

      const result = await service.remove('U001');

      expect(prisma.users.delete).toHaveBeenCalledWith({
        where: { user_id: 'U001' },
        omit: {
          password: true,
        },
      });
      expect(result).toEqual(userWithoutPassword);
    });

    it('should throw NotFoundException when user not found for deletion', async () => {
      const error: any = new Error('Record not found');
      error.code = 'P2025';
      prisma.users.delete.mockRejectedValue(error);

      await expect(service.remove('U999')).rejects.toThrow(NotFoundException);
      await expect(service.remove('U999')).rejects.toThrow(
        'User with ID U999 not found'
      );
    });

    it('should rethrow unexpected error during deletion', async () => {
      const unexpectedError = new Error('Database connection failed');
      prisma.users.delete.mockRejectedValue(unexpectedError);

      await expect(service.remove('U001')).rejects.toThrow(unexpectedError);
    });
  });

  describe('update', () => {
    it('should execute update without error', () => {
      expect(() => service.update('U001')).not.toThrow();
    });
  });
});
