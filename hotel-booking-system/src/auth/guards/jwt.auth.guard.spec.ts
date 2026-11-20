import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtAuthGuard } from './jwt.auth.guard';

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;
  let jwtService: { verify: jest.Mock };
  let usersService: { checkUser: jest.Mock };
  let reflector: { getAllAndOverride: jest.Mock };
  let cacheManager: { get: jest.Mock; set: jest.Mock };

  beforeEach(() => {
    jwtService = { verify: jest.fn() };
    usersService = { checkUser: jest.fn() };
    reflector = { getAllAndOverride: jest.fn().mockReturnValue(false) };
    cacheManager = { get: jest.fn(), set: jest.fn() };

    guard = new JwtAuthGuard(
      jwtService as any,
      usersService as any,
      reflector as any,
      cacheManager as any
    );
  });

  const createMockContext = (headers: Record<string, string> = {}) => {
    const request: {
      headers: Record<string, string>;
      user?: unknown;
      token?: string;
    } = { headers };
    const context = {
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
    return { request, context };
  };

  it('bypasses authentication on public routes', async () => {
    reflector.getAllAndOverride.mockReturnValue(true);
    const { context } = createMockContext();

    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    expect(jwtService.verify).not.toHaveBeenCalled();
  });

  it('returns false when authorization header is missing', async () => {
    const { context } = createMockContext({});

    const result = await guard.canActivate(context);

    expect(result).toBe(false);
  });

  it('returns false when token is empty', async () => {
    const { context } = createMockContext({
      authorization: 'Bearer ',
    });

    const result = await guard.canActivate(context);

    expect(result).toBe(false);
  });

  it('rejects with 401 when token jti is denylisted in cache', async () => {
    const { context } = createMockContext({
      authorization: 'Bearer revoked-token',
    });
    jwtService.verify.mockReturnValue({
      sub: 'U001',
      jti: 'revoked-jti',
    });
    cacheManager.get.mockResolvedValue('revoked');

    await expect(guard.canActivate(context)).rejects.toThrow(
      new UnauthorizedException('Token has been revoked')
    );
    expect(cacheManager.get).toHaveBeenCalledWith('denylist:revoked-jti');
    expect(usersService.checkUser).not.toHaveBeenCalled();
  });

  it('rejects with 401 when token is expired', async () => {
    const { context } = createMockContext({
      authorization: 'Bearer expired-token',
    });
    const expiredError = new Error('jwt expired');
    expiredError.name = 'TokenExpiredError';
    jwtService.verify.mockImplementation(() => {
      throw expiredError;
    });

    await expect(guard.canActivate(context)).rejects.toThrow(
      UnauthorizedException
    );
  });

  it('attaches user and allows request for valid unrevoked token', async () => {
    const mockUser = {
      user_id: 'U001',
      email: 'guest@hotel.com',
      role: 'Regular',
    };
    const { request, context } = createMockContext({
      authorization: 'Bearer valid-token',
    });
    jwtService.verify.mockReturnValue({
      sub: 'U001',
      jti: 'valid-jti',
    });
    cacheManager.get.mockResolvedValue(null);
    usersService.checkUser.mockResolvedValue(mockUser);

    const result = await guard.canActivate(context);

    expect(result).toBe(true);
    expect(request.user).toEqual(mockUser);
    expect(request.token).toBe('valid-token');
  });

  it('returns false when user is not found in database', async () => {
    const { context } = createMockContext({
      authorization: 'Bearer valid-token',
    });
    jwtService.verify.mockReturnValue({
      sub: 'U-UNKNOWN',
      jti: 'valid-jti',
    });
    cacheManager.get.mockResolvedValue(null);
    usersService.checkUser.mockResolvedValue(null);

    const result = await guard.canActivate(context);

    expect(result).toBe(false);
  });
});
