import {
  ConflictException,
  Inject,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { CreateUserDto } from '../api/users/dto/create-user.dto';
import { PrismaService } from '../prisma/prisma.service';
// import { PrismaService } from '@prisma/client';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { randomUUID } from 'crypto';
import { LoginDto } from './dto/login.dto';
import { UpdateUserDto } from '../api/users/dto/update-user.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
    @Inject(CACHE_MANAGER) private cacheManager: Cache
  ) {}
  private readonly logger = new Logger('AuthService');

  async register(registerUserDto: CreateUserDto) {
    const { name, email, password, role } = registerUserDto;
    this.logger.log(`Creating user ${name}`);
    const existingUser = await this.prisma.users.findUnique({
      where: { email: email },
    });

    if (existingUser) {
      this.logger.warn(`User with email: ${email} already exists`);
      throw new ConflictException(`User with email ${email} already exists`);
    }

    const hashed_password: string = await bcrypt.hash(password, 10);

    try {
      const user = await this.prisma.users.create({
        data: {
          name: name,
          email: email,
          password: hashed_password,
          role: role ?? 'Regular',
        },
      });
      this.logger.log(`User ${user.name} created successfully`);

      const { password: _, ...userWithoutPassword } = user;
      return userWithoutPassword;
    } catch (e: any) {
      this.logger.error(`User cannot be created`);
      if (e?.code === 'P2002') {
        throw new ConflictException(`User with email ${email} already exists`);
      }
      throw e;
    }
  }

  private async validateUser(email: string, password: string) {
    try {
      const user = await this.prisma.users.findUnique({
        where: { email },
      });
      if (user && (await bcrypt.compare(password, user.password))) {
        const { password, ...result } = user;
        return result;
      }
    } catch (e: any) {
      this.logger.error(`User with email ${email} not found`);
      throw e;
    }
  }

  async login(login: LoginDto) {
    const user = await this.validateUser(login.email, login.password);
    if (!user) {
      this.logger.warn(`Incorrect password`);
      throw new UnauthorizedException('Incorrect password');
    }
    const payload = {
      username: user.email,
      sub: user.user_id,
      role: user.role,
      jti: randomUUID(),
    };
    return { access_token: this.jwtService.sign(payload) };
  }

  async logout(token: string) {
    try {
      const payload = this.jwtService.verify<{ jti?: string; exp?: number }>(
        token
      );
      if (payload.jti && payload.exp) {
        const remainingMs = payload.exp * 1000 - Date.now();
        if (remainingMs > 0) {
          await this.cacheManager.set(
            `denylist:${payload.jti}`,
            'revoked',
            remainingMs
          );
        }
      }
    } catch {
      // Expired or invalid tokens do not need denylisting
    }
  }

  async update(user_id: string, updateUserDto: UpdateUserDto) {
    this.logger.log(`Updating User ID: ${user_id}`);
    try {
      const { name, email, password, role } = updateUserDto;
      const hashedPassword =
        password ? await bcrypt.hash(password, 10) : undefined;

      const updated_user = await this.prisma.users.update({
        where: {
          user_id: user_id,
        },
        data: {
          name: name,
          email: email,
          password: hashedPassword,
          role: role,
        },
      });
      this.logger.log(
        `Updated user ${updated_user.name} (ID:${updated_user.user_id}) successfully`
      );
      const { password: _, ...userWithoutPassword } = updated_user;
      return userWithoutPassword;
    } catch (error: any) {
      // Prisma throws a specific error code (P2025) if the record is not found
      if (error.code === 'P2025') {
        this.logger.error(`User with ID ${user_id} not found`);
        throw new NotFoundException(`User with ID ${user_id} not found`);
      }
      throw error;
    }
  }
}
