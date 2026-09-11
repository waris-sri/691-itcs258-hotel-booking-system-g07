import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { CreateUserDto } from '../api/users/dto/create-user.dto';
import { PrismaService } from '../prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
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

    const hashed_password = await bcrypt.hash(password, 10);

    try {
      const user = await this.prisma.users.create({
        data: {
          name: name,
          email: email,
          password: hashed_password,
          role: role,
        },
      });
      this.logger.log(`User ${user.name} created successfully`);

      return user;
    } catch (e: any) {
      this.logger.error(`User cannot be create`);
      throw new BadRequestException(e?.message ?? 'Create failed');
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
      throw new BadRequestException(e?.message ?? `User with email ${email} not found`);
    }
  }

  async login(login: LoginDto) {
    const user = await this.validateUser(login.email, login.password);
    if (!user) {
      this.logger.warn(`Incorrect Password`);
      throw new UnauthorizedException('Incorrect Password');
    }
    const payload = { username: user.email, sub: user.user_id, role: user.role };
    return { access_token: this.jwtService.sign(payload) };
  }
}
