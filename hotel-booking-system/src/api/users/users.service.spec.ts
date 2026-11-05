import { Test, TestingModule } from '@nestjs/testing';
import { UsersService } from './users.service';
import { PrismaService } from '../../prisma/prisma.service';
import { NotFoundException } from '@nestjs/common';
import { user_type } from '@prisma/client';

describe('UsersService', () => {
  let service: UsersService;
  let prisma: {
    users: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      delete: jest.Mock;
    };
  };

  const mockUser = {
    user_id: 'U001',
    name: 'John Doe',
    email: 'john@example.com',
    role: user_type.Regular,
    create_at: new Date(),
  };

  const mockAdminUser = {
    user_id: 'U002',
    name: 'Admin User',
    email: 'admin@example.com',
    role: user_type.Admin,
    create_at: new Date(),
  };

  beforeEach(async () => {
    prisma = {
      users: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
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
    it('should log redirect message without error', () => {
      expect(() => service.register()).not.toThrow();
    });
  });

  describe('login', () => {
    it('should log redirect message without error', () => {
      expect(() => service.login()).not.toThrow();
    });
  });

  describe('update', () => {
    it('should log redirect message for update without error', () => {
      expect(() => service.update('U001')).not.toThrow();
    });
  });

  describe('findAll', () => {
    it('should return a list of users omitting password', async () => {
      const users = [mockUser, mockAdminUser];
      prisma.users.findMany.mockResolvedValue(users);

      const result = await service.findAll();

      expect(prisma.users.findMany).toHaveBeenCalledWith({
        omit: { password: true },
      });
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
        omit: { password: true },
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
    it('should return user when found', async () => {
      prisma.users.findUnique.mockResolvedValue(mockUser);

      const result = await service.checkUser('U001');

      expect(prisma.users.findUnique).toHaveBeenCalledWith({
        where: { user_id: 'U001' },
        omit: { password: true },
      });
      expect(result).toEqual(mockUser);
    });

    it('should throw NotFoundException when user not found', async () => {
      prisma.users.findUnique.mockResolvedValue(null);

      await expect(service.checkUser('U999')).rejects.toThrow(NotFoundException);
      await expect(service.checkUser('U999')).rejects.toThrow('User Not Found');
    });
  });

  describe('findOne', () => {
    it('should call checkUser and return user', async () => {
      prisma.users.findUnique.mockResolvedValue(mockUser);

      const result = await service.findOne('U001');

      expect(result).toEqual(mockUser);
    });
  });

  describe('findProfile', () => {
    it('should call findOne and return user profile', async () => {
      prisma.users.findUnique.mockResolvedValue(mockUser);

      const result = await service.findProfile('U001');

      expect(result).toEqual(mockUser);
    });
  });

  describe('remove', () => {
    it('should successfully remove user', async () => {
      prisma.users.delete.mockResolvedValue(mockUser);

      const result = await service.remove('U001');

      expect(prisma.users.delete).toHaveBeenCalledWith({
        where: { user_id: 'U001' },
        omit: { password: true },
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
});
