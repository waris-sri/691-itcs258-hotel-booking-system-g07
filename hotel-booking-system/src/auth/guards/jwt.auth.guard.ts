import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import type { Request } from 'express';
import { UsersService } from '../../api/users/users.service';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from './public.decorator';
import { Reflector } from '@nestjs/core';

interface AuthenticatedRequest extends Request {
  user?: unknown;
  token?: string;
}

interface JwtAuthPayload {
  sub: string;
  jti?: string;
  exp?: number;
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private usersService: UsersService,
    private reflector: Reflector,
    @Inject(CACHE_MANAGER) private cacheManager: Cache
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true; // Bypass authentication
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authHeader = request.headers['authorization'];
    if (!authHeader) return false;
    const [, token] = authHeader.split(' ');
    if (!token) return false;

    try {
      const payload = this.jwtService.verify<JwtAuthPayload>(token);
      if (
        payload.jti &&
        (await this.cacheManager.get(`denylist:${payload.jti}`))
      ) {
        throw new UnauthorizedException('Token has been revoked');
      }
      const user = await this.usersService.checkUser(payload.sub);
      if (!user) return false;
      request.user = user;
      request.token = token;
      return true;
    } catch (err: unknown) {
      if (err instanceof UnauthorizedException) {
        throw err;
      }
      if (
        err instanceof Error &&
        (err.name === 'TokenExpiredError' || err.name === 'JsonWebTokenError')
      ) {
        throw new UnauthorizedException(err.message);
      }
      return false;
    }
  }
}
