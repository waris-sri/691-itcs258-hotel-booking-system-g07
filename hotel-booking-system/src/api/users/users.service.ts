import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
// import { PrismaService } from '@prisma/client';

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

  private readonly logger = new Logger('UsersService');
  register() {
    this.logger.log(`Redirecting to /auth/register`);
  }

  login() {
    this.logger.log(`Redirecting to /auth/login`);
  }

  logout() {
    this.logger.log(`Redirecting to /auth/logout`);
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
      omit: { password: true },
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
      const deleted_user = await this.prisma.users.delete({
        where: {
          user_id: user_id,
        },
        omit: {
          password: true,
        },
      });
      this.logger.log(
        `Deleted user ${deleted_user.name} (ID:${deleted_user.user_id}) successfully`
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

  update(user_id: string) {
    this.logger.log(`Redirecting to /auth/update/${user_id}`);
  }

  findProfile(id: string) {
    return this.findOne(id);
  }
}
