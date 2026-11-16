import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { user_type } from '@prisma/client';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';
import { PrismaService } from '../../prisma/prisma.service';

// import { PrismaService } from '@prisma/client';

@Injectable()
export class BookingsService {
  private readonly logger = new Logger('BookingsService');

  constructor(private readonly prisma: PrismaService) {}

  async create(createBookingDto: CreateBookingDto, userId: string) {
    if (!createBookingDto.room_id) {
      this.logger.error(`Provide the available Room ID first`);
      throw new BadRequestException('Provide the available Room ID first');
    }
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
        `Room ${createBookingDto.room_id} is already booked for the selected dates (Booking ID: ${conflictingBooking.booking_id}), which are check-in on ${checkIn.toDateString()} at ${checkIn.toLocaleTimeString()}, check-out on ${checkOut.toLocaleDateString()} at ${checkOut.toLocaleTimeString()})`
      );
      throw new ConflictException(
        `Room ${createBookingDto.room_id} is already booked for the selected dates (Booking ID: ${conflictingBooking.booking_id}), which are check-in on ${checkIn.toDateString()} at ${checkIn.toLocaleTimeString()}, check-out on ${checkOut.toLocaleDateString()} at ${checkOut.toLocaleTimeString()})`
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
        `Created Booking of Room ${createBookingDto.room_id} successfully with Booking ID: ${create_booking.booking_id}`
      );
      return create_booking;
    } catch (error: any) {
      this.logger.error(
        `Booking of Room ${createBookingDto.room_id} cannot be created`
      );
      throw new NotFoundException(
        `Room ${createBookingDto.room_id} is not found, so the booking cannot be created`
      );
    }
  }

  async findAll() {
    this.logger.log(`Finding all bookings`);
    return await this.prisma.booking.findMany({
      orderBy: { created_at: 'desc' },
    });
  }

  async findManyForUser(userId?: string) {
    this.logger.log(`Finding all bookings of user ID: ${userId}`);
    return await this.prisma.booking.findMany({
      where: userId ? { user_id: userId } : {},
      orderBy: { created_at: 'desc' },
    });
  }
  async findOneForUser(booking_id: string, userId?: string) {
    this.logger.log(`Finding a booking with Booking ID: ${booking_id}`);
    const booking = await this.prisma.booking.findFirst({
      where: { booking_id, user_id: userId },
    });
    if (!booking) {
      this.logger.error(`Booking with ID: ${booking_id} not found`);
      throw new NotFoundException(`Booking with ID ${booking_id} not found`);
    }
    return booking;
  }

  async updateBooking(
    id: string,
    updateBookingDto: UpdateBookingDto,
    actor: { user_id: string; role: user_type }
  ) {
    this.logger.log(`Updating Booking ID: ${id}`);
    const booking = await this.prisma.booking.findUnique({
      where: { booking_id: id },
    });
    if (!booking) {
      this.logger.error(`Booking with ID: ${id} not found`);
      throw new NotFoundException(`Booking with ID ${id} not found`);
    }

    if (actor.role !== user_type.Admin) {
      if (booking.user_id !== actor.user_id) {
        throw new ForbiddenException('You can only update your own bookings');
      }
      if (
        updateBookingDto.status !== undefined &&
        updateBookingDto.status !== 'Cancelled'
      ) {
        throw new ForbiddenException('Only Admins can change booking status');
      }
    }

    const hasDateChanges =
      updateBookingDto.check_in_datetime !== undefined ||
      updateBookingDto.check_out_datetime !== undefined;
    const hasStatusChange = updateBookingDto.status !== undefined;
    if (!hasDateChanges && !hasStatusChange) {
      throw new BadRequestException(
        'At least one booking field must be provided'
      );
    }

    const data: {
      check_in_datetime?: Date;
      check_out_datetime?: Date;
      status?: UpdateBookingDto['status'];
    } = {};

    if (hasDateChanges) {
      if (booking.status === 'Cancelled' || booking.status === 'Paid') {
        throw new BadRequestException(
          'Dates cannot be changed for cancelled or paid bookings'
        );
      }

      const checkIn =
        updateBookingDto.check_in_datetime !== undefined ?
          new Date(updateBookingDto.check_in_datetime)
        : booking.check_in_datetime;
      const checkOut =
        updateBookingDto.check_out_datetime !== undefined ?
          new Date(updateBookingDto.check_out_datetime)
        : booking.check_out_datetime;
      if (
        !Number.isFinite(checkIn.getTime()) ||
        !Number.isFinite(checkOut.getTime()) ||
        checkIn >= checkOut
      ) {
        this.logger.error(
          'Check-in date/time must be before check-out date/time'
        );
        throw new BadRequestException(
          'Check-in date/time must be before check-out date/time'
        );
      }

      const conflictingBooking = await this.prisma.booking.findFirst({
        where: {
          room_id: booking.room_id,
          booking_id: { not: id },
          status: { not: 'Cancelled' },
          check_in_datetime: { lt: checkOut },
          check_out_datetime: { gt: checkIn },
        },
      });
      if (conflictingBooking) {
        throw new ConflictException(
          `Room ${booking.room_id} is already booked for the selected dates (Booking ID: ${conflictingBooking.booking_id})`
        );
      }

      if (updateBookingDto.check_in_datetime !== undefined) {
        data.check_in_datetime = checkIn;
      }
      if (updateBookingDto.check_out_datetime !== undefined) {
        data.check_out_datetime = checkOut;
      }
    }

    if (hasStatusChange) {
      data.status = updateBookingDto.status;
    }

    try {
      const updated_booking = await this.prisma.booking.update({
        where: { booking_id: id },
        data,
      });
      const roleLabel = actor.role === user_type.Admin ? 'Admin' : 'Regular';
      this.logger.log(
        `[${roleLabel}] Updated Booking of Room ID: ${updated_booking.room_id} (Booking ID: ${updated_booking.booking_id}) successfully`
      );
      return updated_booking;
    } catch (error: any) {
      if (error?.code === 'P2025') {
        this.logger.error(`Booking with ID: ${id} not found`);
        throw new NotFoundException(`Booking with ID ${id} not found`);
      }
      throw error;
    }
  }
  async remove(id: string) {
    this.logger.log(`Deleting Booking ID: ${id}`);
    try {
      const deleted_booking = await this.prisma.booking.delete({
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
      if (error?.code === 'P2025') {
        this.logger.error(`Booking with ID: ${id} not found`);
        throw new NotFoundException(`Booking with ID ${id} not found`);
      }
      throw error;
    }
  }
}
