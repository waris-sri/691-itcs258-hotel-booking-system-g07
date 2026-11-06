import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { PrismaService } from '../../prisma/prisma.service';
// import { PrismaService } from '@prisma/client';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  /** Used by JwtAuthGuard: loads the logged-in user (without the password). */
  async checkUser(user_id: string) {
    const user = await this.prisma.users.findUnique({
      where: { user_id },
      omit: { password: true },
    });
    if (!user) {
      this.logger.error(`User ${user_id} not found`);
      throw new NotFoundException('User Not Found');
    }
    return user;
  }
  constructor(private readonly prisma: PrismaService) {}

  private readonly logger = new Logger('RoomsService');
  async create(dto: CreateUserDto) {
    this.logger.log(`Creating User: ${dto.name}`);
    try {
      const create_user = await this.prisma.users.create({
        data: {
          name: dto.name,
          email: dto.email,
          password: dto.password,
          role: dto.role,
        },
      });
      this.logger.log(`User ${create_user.name} created successfully`);
      return create_user;
    } catch (e: any) {
      this.logger.error(`User cannot be create\n${e.message}`);
      throw new BadRequestException(e?.message ?? 'Create failed');
    }
  }

  findAll() {
    this.logger.log(`Finding All Users`);
    return this.prisma.users.findMany();
  }

  async findAdmin() {
    this.logger.log(`Finding User Admin`);
    const user = await this.prisma.users.findMany({ where: { role: 'Admin' } });
    if (user.length === 0) {
      this.logger.log(`Admin user not found`);
      throw new NotFoundException('Admin Users Not Found');
    }
    return user;
  }

  async findOne(user_id: string) {
    this.logger.log(`Finding User ${user_id}`);
    const user = await this.prisma.users.findUnique({ where: { user_id } });
    if (!user) {
      this.logger.error(`User ${user_id} not found`);
      throw new NotFoundException('User Not Found');
    }
    return user;
  }

  async remove(user_id: string) {
    this.logger.log(`Deleting User ID: ${user_id}`);
    try {
      const deleted_user = await this.prisma.users.delete({
        where: {
          user_id: user_id,
        },
      });
      this.logger.log(
        `Deleted user ${deleted_user.name} (ID:${deleted_user.user_id}) successfully`,
      );
      return deleted_user;
    } catch (error: any) {
      // Prisma throws a specific error code (P2025) if the record is not found
      if (error.code === 'P2025') {
        this.logger.error(`User with ID ${user_id} not found`);
        throw new NotFoundException(`User with ID ${user_id} not found`);
      }
      throw error;
    }
  }

  async update(user_id: string, dto: UpdateUserDto) {
    this.logger.log(`Updating User ID: ${user_id}`);
    try {
      const updated_user = await this.prisma.users.update({
        where: {
          user_id: user_id,
        },
        data: {
          name: dto?.name,
          email: dto?.email,
          password: dto?.password,
          role: dto?.role,
        },
      });
      this.logger.log(
        `Updated user ${updated_user.name} (ID:${updated_user.user_id}) successfully`,
      );
      return updated_user;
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
