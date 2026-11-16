import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { UsersService } from '../../api/users/users.service';
import { JwtService } from '@nestjs/jwt';
import { IS_PUBLIC_KEY } from './public.decorator';
import { Reflector } from '@nestjs/core';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private usersService: UsersService,
    private reflector: Reflector
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true; // Bypass authentication
    }

    const request = context.switchToHttp().getRequest();
    const authHeader = request.headers['authorization'];
    if (!authHeader) return false;
    const [, token] = authHeader.split(' ');
    try {
      const payload = this.jwtService.verify(token, {
        secret: process.env.JWT_SECRET || 'jwt-default-secret',
      });
      const user = await this.usersService.checkUser(payload.sub);
      if (!user) return false;
      request.user = user;
      return true;
    } catch (err) {
      console.log(err);
      return false;
    }
  }
}
