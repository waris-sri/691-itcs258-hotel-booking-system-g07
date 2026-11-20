import { Test, TestingModule } from '@nestjs/testing';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { AuthService } from './auth.service';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { user_type } from '@prisma/client';

describe('AuthService', () => {
  let service: AuthService;
  let jwtService: { sign: jest.Mock; verify: jest.Mock };
  let cacheManager: { get: jest.Mock; set: jest.Mock };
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
    jwtService = { sign: jest.fn(), verify: jest.fn() };
    cacheManager = { get: jest.fn(), set: jest.fn() };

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
        {
          provide: CACHE_MANAGER,
          useValue: cacheManager,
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
        jti: expect.any(String),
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

  describe('logout', () => {
    it('stores token jti in cache denylist with remaining TTL', async () => {
      const now = 1700000000000;
      jest.spyOn(Date, 'now').mockReturnValue(now);
      const expInSeconds = 1700000600; // 600 seconds later (10 min)
      jwtService.verify.mockReturnValue({
        sub: 'U001',
        jti: 'abc-123',
        exp: expInSeconds,
      });

      await service.logout('valid-token');

      expect(jwtService.verify).toHaveBeenCalledWith('valid-token');
      expect(cacheManager.set).toHaveBeenCalledWith(
        'denylist:abc-123',
        'revoked',
        600 * 1000
      );
    });

    it('ignores expired or invalid token on logout', async () => {
      jwtService.verify.mockImplementation(() => {
        throw new Error('jwt expired');
      });

      await expect(service.logout('expired-token')).resolves.not.toThrow();
      expect(cacheManager.set).not.toHaveBeenCalled();
    });
  });
});
