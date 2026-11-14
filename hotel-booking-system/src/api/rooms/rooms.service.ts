import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { PrismaService } from '../../prisma/prisma.service';
// import { PrismaService } from '@prisma/client';

@Injectable()
export class RoomsService {
  constructor(private readonly prisma: PrismaService) {}

  private readonly logger = new Logger('RoomsService');
  async create(dto: CreateRoomDto) {
    this.logger.log(`Creating Room: ${dto.name}`);
    try {
      const create_room = await this.prisma.room.create({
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
      const errorMessage = e instanceof Error ? e.message : 'Room failed';
      this.logger.error(`Room cannot be create\n${errorMessage}`);
      throw new BadRequestException(
        (e as Record<string, unknown>)?.message ?? 'Room failed'
      );
    }
  }

  findAll() {
    this.logger.log(`Finding All Rooms`);
    return this.prisma.room.findMany();
  }

  async findOne(room_id: string) {
    this.logger.log(`Finding room ID: ${room_id}`);
    const room = await this.prisma.room.findUnique({ where: { room_id } });
    if (!room) {
      this.logger.error(`Room ${room_id} Not Found`);
      throw new NotFoundException('Room Not Found');
    }
    return room;
  }

  async remove(room_id: string) {
    this.logger.log(`Deleting Room ID: ${room_id}`);
    try {
      const deleted_room = await this.prisma.room.delete({
        where: {
          room_id: room_id,
        },
      });
      this.logger.log(
        `Deleted room ${deleted_room.name} (ID:${deleted_room.room_id}) successfully`
      );
      return deleted_room;
    } catch (error) {
      // Prisma throws a specific error code (P2025) if the record is not found
      if ((error as Record<string, unknown>).code === 'P2025') {
        throw new NotFoundException(`Room with ID ${room_id} not found`);
      }
      throw error;
    }
  }

  async update(room_id: string, dto: UpdateRoomDto) {
    this.logger.log(`Updating Room ID: ${room_id}`);
    try {
      const updated_room = await this.prisma.room.update({
        where: {
          room_id: room_id,
        },
        data: {
          name: dto.name,
          capacity: dto.capacity,
          price_per_night: dto.price_per_night,
          description: dto.description,
          image_url: dto.image_url,
          is_active: dto.is_active,
        },
      });
      this.logger.log(
        `Updated Room ${updated_room.name} (ID:${updated_room.room_id}) successfully`
      );
      return updated_room;
    } catch (error) {
      if ((error as Record<string, unknown>).code === 'P2025') {
        throw new NotFoundException(`Room with ID ${room_id} not found`);
      }
      throw error;
    }
  }

  async findActive() {
    this.logger.log(`Finding active room`);
    const room = await this.prisma.room.findMany({
      where: { is_active: true },
    });
    if (!room) {
      this.logger.error(`No active room available`);
      throw new NotFoundException('No active room available');
    }
    return room;
  }

  async deactivate(id: string) {
    this.logger.log(`Deactivating Room ID: ${id}`);
    try {
      const updated_room = await this.prisma.room.update({
        where: {
          room_id: id,
        },
        data: {
          is_active: false,
        },
      });
      this.logger.log(
        `Deactivated Room ${updated_room.name} (ID:${updated_room.room_id}) successfully`
      );
      return updated_room;
    } catch (error) {
      if ((error as Record<string, unknown>).code === 'P2025') {
        throw new NotFoundException(`Room with ID ${id} not found`);
      }
      throw error;
    }
  }

  async activate(id: string) {
    this.logger.log(`Activating Room ID: ${id}`);
    try {
      const updated_room = await this.prisma.room.update({
        where: {
          room_id: id,
        },
        data: {
          is_active: false,
        },
      });
      this.logger.log(
        `Activated Room ${updated_room.name} (ID:${updated_room.room_id}) successfully`
      );
      return updated_room;
    } catch (error) {
      if ((error as Record<string, unknown>).code === 'P2025') {
        throw new NotFoundException(`Room with ID ${id} not found`);
      }
      throw error;
    }
  }
}
