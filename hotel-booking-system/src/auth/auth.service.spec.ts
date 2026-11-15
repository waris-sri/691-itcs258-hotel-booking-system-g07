import { Test, TestingModule } from '@nestjs/testing';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { user_type } from '@prisma/client';

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: { sign: jest.Mock };
  let prisma: {
    users: { update: jest.Mock; findUnique: jest.Mock; create: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      users: {
        update: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
      },
    };
    jwtService = { sign: jest.fn() };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
        {
          provide: JwtService,
          useValue: jwtService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('update', () => {
    it('should update user without hashing password when password is not provided', async () => {
      const mockUpdatedUser = {
        user_id: 'U003',
        name: 'Updated Name',
        email: 'user@test.com',
        role: user_type.Admin,
      };

      prisma.users.update.mockResolvedValue(mockUpdatedUser);

      const result = await service.update('U003', {
        role: user_type.Admin,
      });

      expect(prisma.users.update).toHaveBeenCalledWith({
        where: { user_id: 'U003' },
        data: {
          name: undefined,
          email: undefined,
          password: undefined,
          role: user_type.Admin,
        },
      });
      expect(result).toEqual(mockUpdatedUser);
    });

    it('should hash password and update user when password is provided', async () => {
      const mockUpdatedUser = {
        user_id: 'U003',
        name: 'Updated Name',
        email: 'user@test.com',
        role: user_type.Regular,
      };

      prisma.users.update.mockResolvedValue(mockUpdatedUser);

      const result = await service.update('U003', {
        password: 'newpassword123',
      });

      expect(prisma.users.update).toHaveBeenCalledWith({
        where: { user_id: 'U003' },
        data: {
          name: undefined,
          email: undefined,
          password: expect.any(String),
          role: undefined,
        },
      });

      const calledData = prisma.users.update.mock.calls[0][0].data;
      expect(await bcrypt.compare('newpassword123', calledData.password)).toBe(
        true
      );
      expect(result).toEqual(mockUpdatedUser);
    });
  });

  describe('login', () => {
    it('authenticates a user and returns a signed access token', async () => {
      const email = 'guest@example.com';
      const password = 'password123';
      prisma.users.findUnique.mockResolvedValue({
        user_id: 'U001',
        email,
        password: await bcrypt.hash(password, 4),
        role: user_type.Regular,
      });
      jwtService.sign.mockReturnValue('signed-token');

      await expect(service.login({ email, password })).resolves.toEqual({
        access_token: 'signed-token',
      });
      expect(prisma.users.findUnique).toHaveBeenCalledWith({
        where: { email },
      });
      expect(jwtService.sign).toHaveBeenCalledWith({
        username: email,
        sub: 'U001',
        role: user_type.Regular,
      });
    });

    it('rejects credentials for an unknown user', async () => {
      prisma.users.findUnique.mockResolvedValue(null);

      await expect(
        service.login({ email: 'unknown@example.com', password: 'password123' })
      ).rejects.toThrow('Incorrect password');
      expect(jwtService.sign).not.toHaveBeenCalled();
    });
  });
});
