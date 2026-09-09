import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class RoomService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly logger = new Logger('RoomsService');
  async create(dto: CreateRoomDto) {
    this.logger.log(`Creating Room: ${dto.name}`);
    try {
      let create_room = await this.prisma.room.create({
        data: {
          name: dto.name,
          capacity: dto.capacity,
          price_per_night: dto.price_per_night,
          description: dto.description,
          image_url: dto.image_url,
          is_active: dto.is_active,
        },
      });
      this.logger.log(`Room ${create_room.name} created successfully`);
      return create_room;
    } catch (e: any) {
      this.logger.error(`Room cannot be create\n${e.message}`);
      throw new BadRequestException(e?.message ?? 'Room failed');
    }
  }

  findAll() {
    return this.prisma.room.findMany();
  }

  async findOne(room_id: string) {
    const room = await this.prisma.room.findUnique({ where: { room_id } });
    if (!room) throw new NotFoundException('Room Not Found');
    return room;
  }

  async remove(room_id: string) {
    this.logger.log(`Deleting Room ID: ${room_id}`);
    try {
      let deleted_room = await this.prisma.room.delete({
        where: {
          room_id: room_id,
        },
      });
      this.logger.log(
        `Deleted room ${deleted_room.name} (ID:${deleted_room.room_id}) successfully`,
      );
      return deleted_room;
    } catch (error) {
      // Prisma throws a specific error code (P2025) if the record is not found
      if (error.code === 'P2025') {
        throw new NotFoundException(`Room with ID ${room_id} not found`);
      }
      throw error;
    }
  }
}
