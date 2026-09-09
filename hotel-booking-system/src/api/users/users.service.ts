import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly logger = new Logger('RoomsService');
  async create(dto: CreateUserDto) {
    this.logger.log(`Creating User: ${dto.name}`);
    try {
      let create_user = await this.prisma.users.create({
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
    return this.prisma.users.findMany();
  }

  async findAdmin() {
    const user = await this.prisma.users.findMany({ where: { role: 'Admin' } });
    if (user.length === 0) throw new NotFoundException('Admin Users Not Found');
    return user;
  }

  async findOne(user_id: string) {
    const user = await this.prisma.users.findUnique({ where: { user_id } });
    if (!user) throw new NotFoundException('User Not Found');
    return user;
  }

  async remove(user_id: string) {
    this.logger.log(`Deleting User ID: ${user_id}`);
    try {
      let deleted_user = await this.prisma.users.delete({
        where: {
          user_id: user_id,
        },
      });
      this.logger.log(`Deleted user ${deleted_user.name} (ID:${deleted_user.user_id}) successfully`);
      return deleted_user;
    } catch (error) {
      // Prisma throws a specific error code (P2025) if the record is not found
      if (error.code === 'P2025') {
        throw new NotFoundException(`User with ID ${user_id} not found`);
      }
      throw error;
    }
  }
}
