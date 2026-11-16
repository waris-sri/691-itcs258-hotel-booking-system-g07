import {
  BadRequestException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { room_status } from '@prisma/client';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { SearchRoomsQueryDto } from './dto/search-rooms-query.dto';
import { PrismaService } from '../../prisma/prisma.service';

const BLOCKING: room_status[] = [
  room_status.Pending,
  room_status.Approved,
  room_status.Paid,
];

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

  findAll(query?: SearchRoomsQueryDto) {
    if (
      query &&
      (query.name !== undefined ||
        query.check_in_datetime !== undefined ||
        query.check_out_datetime !== undefined ||
        query.min_capacity !== undefined ||
        query.max_capacity !== undefined ||
        query.min_price !== undefined ||
        query.max_price !== undefined)
    ) {
      return this.searchAvailableRooms(query);
    }
    this.logger.log(`Finding All Rooms`);
    return this.prisma.room.findMany();
  }

  searchAvailableRooms(q: SearchRoomsQueryDto) {
    this.logger.log(
      `Searching available rooms with query: ${JSON.stringify(q)}`
    );

    const hasCheckIn =
      q.check_in_datetime !== undefined &&
      q.check_in_datetime !== null &&
      q.check_in_datetime !== '';
    const hasCheckOut =
      q.check_out_datetime !== undefined &&
      q.check_out_datetime !== null &&
      q.check_out_datetime !== '';

    if ((hasCheckIn && !hasCheckOut) || (!hasCheckIn && hasCheckOut)) {
      throw new BadRequestException(
        'Both check_in_datetime and check_out_datetime must be provided together.'
      );
    }

    let start: Date | undefined;
    let end: Date | undefined;

    if (hasCheckIn && hasCheckOut) {
      start = new Date(q.check_in_datetime!);
      end = new Date(q.check_out_datetime!);

      if (isNaN(start.getTime()) || isNaN(end.getTime())) {
        throw new BadRequestException(
          'check_in_datetime and check_out_datetime must be valid ISO date strings.'
        );
      }

      if (end <= start) {
        throw new BadRequestException(
          'check_out_datetime must be after check_in_datetime.'
        );
      }
    }

    const minCap =
      q.min_capacity !== undefined ? Number(q.min_capacity) : undefined;
    const maxCap =
      q.max_capacity !== undefined ? Number(q.max_capacity) : undefined;
    const minPrice =
      q.min_price !== undefined ? Number(q.min_price) : undefined;
    const maxPrice =
      q.max_price !== undefined ? Number(q.max_price) : undefined;

    if (minCap !== undefined && maxCap !== undefined && minCap > maxCap) {
      throw new BadRequestException(
        'min_capacity cannot be greater than max_capacity.'
      );
    }

    if (
      minPrice !== undefined &&
      maxPrice !== undefined &&
      minPrice > maxPrice
    ) {
      throw new BadRequestException(
        'min_price cannot be greater than max_price.'
      );
    }

    const where: any = {
      is_active: true,
    };

    if (q.name) {
      where.name = { contains: q.name, mode: 'insensitive' };
    }

    if (minCap !== undefined || maxCap !== undefined) {
      where.capacity = {
        ...(minCap !== undefined ? { gte: minCap } : {}),
        ...(maxCap !== undefined ? { lte: maxCap } : {}),
      };
    }

    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price_per_night = {
        ...(minPrice !== undefined ? { gte: minPrice } : {}),
        ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
      };
    }

    if (start && end) {
      where.booking = {
        none: {
          status: { in: BLOCKING },
          check_in_datetime: { lt: end },
          check_out_datetime: { gt: start },
        },
      };
    }

    return this.prisma.room.findMany({
      where,
      orderBy: { capacity: 'asc' },
    });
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
    if (!room || room.length === 0) {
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
          is_active: true,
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
