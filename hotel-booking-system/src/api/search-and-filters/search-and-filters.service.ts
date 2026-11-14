import { BadRequestException, Injectable } from '@nestjs/common';
import { room_status } from '@prisma/client';
// import { PrismaService } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import { SearchRoomsQueryDto } from './dto/search-rooms-query.dto';

// Bookings in these statuses block a room. Cancelled ones don't.
const BLOCKING: room_status[] = [
  room_status.Pending,
  room_status.Approved,
  room_status.Paid,
];

@Injectable()
export class SearchAndFiltersService {
  constructor(private readonly prisma: PrismaService) {}

  searchAvailableRooms(q: SearchRoomsQueryDto) {
    const start =
      q.check_in_datetime ? new Date(q.check_in_datetime) : undefined;
    const end =
      q.check_out_datetime ? new Date(q.check_out_datetime) : undefined;

    if (start && end && end <= start) {
      throw new BadRequestException(
        'check_out_datetime must be after check_in_datetime.'
      );
    }
    if (
      q.min_capacity !== undefined &&
      q.max_capacity !== undefined &&
      q.min_capacity > q.max_capacity
    ) {
      throw new BadRequestException(
        'min_capacity cannot be greater than max_capacity.'
      );
    }

    return this.prisma.room.findMany({
      where: {
        is_active: true,
        capacity: { gte: q.min_capacity, lte: q.max_capacity },
        name: q.name ? { contains: q.name, mode: 'insensitive' } : undefined,
        ...(start && end ?
          {
            booking: {
              none: {
                status: { in: BLOCKING },
                check_in_datetime: { lt: end },
                check_out_datetime: { gt: start },
              },
            },
          }
        : {}),
      },
      orderBy: { capacity: 'asc' },
    });
  }
}
