import {
  BadRequestException,
  ConflictException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';
import { PrismaService } from '../../prisma/prisma.service';
// import { PrismaService } from '@prisma/client';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}
  private readonly logger = new Logger('BookingsService');

  async create(createBookingDto: CreateBookingDto, userId: string) {
    this.logger.log(`Creating Booking: ${createBookingDto.room_id}`);
    const checkIn = new Date(createBookingDto.check_in_datetime);
    const checkOut = new Date(createBookingDto.check_out_datetime);

    if (checkIn >= checkOut) {
      this.logger.error(
        `Check-in date/time must be before check-out date/time`
      );
      throw new BadRequestException(
        'Check-in date/time must be before check-out date/time'
      );
    }

    // prevent from double-booking a room
    // two date ranges overlap if and only if each one starts before the other ends
    const conflictingBooking = await this.prisma.booking.findFirst({
      where: {
        room_id: createBookingDto.room_id,
        status: { not: 'Cancelled' }, // ignore cancelled bookings
        check_in_datetime: { lt: checkOut }, // existing booking starts before the new one ends
        check_out_datetime: { gt: checkIn }, // existing booking ends after the new one starts
      },
    });
    if (conflictingBooking) {
      this.logger.error(
        `Room ${createBookingDto.room_id} is already booked for the selected dates, which are check-in on ${checkIn.toDateString()} at ${checkIn.toLocaleTimeString()}, check-out on ${checkOut.toLocaleDateString()} at ${checkOut.toLocaleTimeString()})`
      );
      throw new ConflictException(
        `Room ${createBookingDto.room_id} is already booked for the selected dates, which are check-in on ${checkIn.toDateString()} at ${checkIn.toLocaleTimeString()}, check-out on ${checkOut.toLocaleDateString()} at ${checkOut.toLocaleTimeString()})`
      );
    }

    try {
      const create_booking = await this.prisma.booking.create({
        data: {
          room_id: createBookingDto.room_id,
          user_id: userId,
          check_in_datetime: checkIn,
          check_out_datetime: checkOut,
        },
      });
      this.logger.log(
        `Created Booking of Room ${createBookingDto.room_id} successfully`
      );
      this.logger.log(
        `Created Booking of Room ${createBookingDto.room_id} successfully`
      );
      return create_booking;
    } catch (error: any) {
      this.logger.error(
        `Booking of Room ${createBookingDto.room_id} cannot be created`
      );
      this.logger.error(
        `Booking of Room ${createBookingDto.room_id} cannot be created`
      );
      throw new BadRequestException(error?.message ?? 'Booking failed');
    }
  }

  async findAll(userId?: string) {
    this.logger.log(`Finding all bookings of user ID: ${userId}`);
    return await this.prisma.booking.findMany({
      where: userId ? { user_id: userId } : {},
      orderBy: { created_at: 'desc' },
    });
  }

  async findOneForUser(booking_id: string, userId: string) {
    this.logger.log(`Finding a booking with Booking ID: ${booking_id}`);
    const booking = await this.prisma.booking.findFirst({
      where: { booking_id, user_id: userId },
    });
    if (!booking)
      throw new NotFoundException(`Booking with ID ${booking_id} not found`);
    return booking;
    if (!booking)
      throw new NotFoundException(`Booking with ID ${booking_id} not found`);
    return booking;
  }

  async updateStatus(id: string, updateBookingDto: UpdateBookingDto) {
    this.logger.log(`Updating Booking ID: ${id}`);
    try {
      const updated_booking = await this.prisma.booking.update({
        where: {
          booking_id: id,
        },
        data: {
          status: updateBookingDto.status,
        },
      });
      this.logger.log(
        `Updated Booking of Room ID: ${updated_booking.room_id} (Booking ID: ${updated_booking.booking_id}) to ${updateBookingDto.status} successfully`,
        `Updated Booking of Room ID: ${updated_booking.room_id} (Booking ID: ${updated_booking.booking_id}) to ${updateBookingDto.status} successfully`
      );
      return updated_booking;
    } catch (error: any) {
      // Prisma throws a specific error code (P2025) if the record is not found
      if (error.code === 'P2025') {
        throw new NotFoundException(`Booking with ID ${id} not found`);
      }
      throw error;
    }
  }

  async remove(id: string) {
    this.logger.log(`Deleting Booking ID: ${id}`);
    try {
      let deleted_booking = await this.prisma.booking.delete({
        where: {
          booking_id: id,
        },
      });
      this.logger.log(
        `Deleted Booking of Room ID: ${deleted_booking.room_id} (Booking ID: ${deleted_booking.booking_id}) successfully`,
        `Deleted Booking of Room ID: ${deleted_booking.room_id} (Booking ID: ${deleted_booking.booking_id}) successfully`
      );
      return deleted_booking;
    } catch (error: any) {
      // Prisma throws a specific error code (P2025) if the record is not found
      if (error.code === 'P2025') {
        throw new NotFoundException(`Booking with ID ${id} not found`);
      }
      throw error;
    }
  }
}
