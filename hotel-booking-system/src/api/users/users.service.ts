import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly logger = new Logger('UsersService');
  register() {
    this.logger.log(`Redirecting to /auth/register`);
  }

  login() {
    this.logger.log(`Redirecting to /auth/login`);
  }

  findAll() {
    this.logger.log(`Finding All Users`);
    return this.prisma.users.findMany({
      omit: {
        password: true,
      },
    });
  }

  async findAdmin() {
    this.logger.log(`Finding User Admin`);
    const user = await this.prisma.users.findMany({
      where: { role: 'Admin' },
      omit: {
        password: true,
      },
    });
    if (user.length === 0) {
      this.logger.log(`Admin user not found`);
      throw new NotFoundException('Admin Users Not Found');
    }
    return user;
  }

  async findOne(user_id: string) {
    this.logger.log(`Finding User ${user_id}`);
    const user = await this.prisma.users.findUnique({
      where: { user_id },
      omit: {
        password: true,
      },
    });
    if (!user) {
      this.logger.error(`User ${user_id} not found`);
      throw new NotFoundException('User Not Found');
    }
    return user;
  }

  async remove(user_id: string) {
    this.logger.log(`Deleting User ID: ${user_id}`);
    try {
      let deleted_user = await this.prisma.users.delete({
        where: {
          user_id: user_id,
        },
        omit: {
          password: true,
        },
      });
      this.logger.log(
        `Deleted user ${deleted_user.name} (ID:${deleted_user.user_id}) successfully`,
      );
      return deleted_user;
    } catch (error) {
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
      let updated_user = await this.prisma.users.update({
        where: {
          user_id: user_id,
        },
        data: {
          name: dto.name,
          email: dto.email,
          password: dto.password,
          role: dto.role,
        },
      });
      this.logger.log(
        `Updated user ${updated_user.name} (ID:${updated_user.user_id}) successfully`,
      );
      return updated_user;
    } catch (error) {
      // Prisma throws a specific error code (P2025) if the record is not found
      if (error.code === 'P2025') {
        this.logger.error(`User with ID ${user_id} not found`);
        throw new NotFoundException(`User with ID ${user_id} not found`);
      }
      throw error;
    }
  }
}
