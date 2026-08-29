import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  // create(createUserDto: CreateUserDto) {
  //   return 'This action adds a new user';
  // }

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

  // update(id: number, updateUserDto: UpdateUserDto) {
  //   return `This action updates a #${id} user`;
  // }
  //
  // remove(id: number) {
  //   return `This action removes a #${id} user`;
  // }
}
