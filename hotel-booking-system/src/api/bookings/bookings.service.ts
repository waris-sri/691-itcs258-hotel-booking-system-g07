import { BadRequestException, Injectable, Logger, NotFoundException } from '@nestjs/common';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}
  private readonly logger = new Logger('BookingsService');

  async create(createBookingDto: CreateBookingDto) {
    this.logger.log(`Creating Booking: ${createBookingDto.room_id}`);
    try {
      let create_booking = await this.prisma.booking.create({
        data: {
          room_id: createBookingDto.room_id,
          check_in_datetime: createBookingDto.check_in_datetime,
          check_out_datetime: createBookingDto.check_out_datetime,
        },
      });
      this.logger.log(`Created Booking: ${createBookingDto.room_id} successfully`);
      return create_booking;
    } catch (error: any) {
      this.logger.error(`Booking ${createBookingDto.room_id} cannot be created`);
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

  async findOne(booking_id: string) {
    this.logger.log(`Finding a booking with Booking ID: ${booking_id}`);
    return await this.prisma.booking.findUnique({
      where: { booking_id },
    });
  }

  async update(id: string, updateBookingDto: UpdateBookingDto) {
    this.logger.log(`Updating Booking ID: ${id}`);
    try {
      let updated_booking = await this.prisma.booking.update({
        where: {
          booking_id: id,
        },
        data: {
          room_id: updateBookingDto.room_id,
          check_in_datetime: updateBookingDto.check_in_datetime,
          check_out_datetime: updateBookingDto.check_out_datetime,
        },
      });
      this.logger.log(
        `Updated Booking of Room ID: ${updated_booking.room_id} (Booking ID: ${updated_booking.booking_id}) successfully`,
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
