import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
import { UpdateBookingDto } from './dto/update-booking.dto';
import { JwtAuthGuard } from '../../auth/guards/jwt.auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { Throttle } from '@nestjs/throttler';
import { Roles } from '../../auth/guards/roles.decorator';
import { user_type } from '@prisma/client';

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('bookings')
@UseInterceptors(CacheInterceptor)
@Throttle({ default: { limit: 200, ttl: 10 * 60 * 1000 } })
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  // FIX: role branching implementation

  @Roles(user_type.Regular)
  @Post()
  createBooking(@Req() req: any, @Body() createBookingDto: CreateBookingDto) {
    return this.bookingsService.create(createBookingDto, req.user.user_id);
  }

  @Roles(user_type.Admin)
  @Get()
  findAllBookings() {
    return this.bookingsService.findAll();
  }

  @Get('my-bookings')
  findMyBookings(@Req() req) {
    return this.bookingsService.findAll(req.user.user_id);
  }

  @Get('my-bookings/:bookingId') // detail (FR-24), service checks owner
  findOneBooking(@Req() req, @Param('bookingId') bookingId: string) {
    return this.bookingsService.findOne(bookingId);
  }

  @Roles(user_type.Admin)
  @Get('bookings/:userId')
  findBookingsByUser(@Param('userId') userId: string) {
    return this.bookingsService.findAll(userId);
  }

  @Roles(user_type.Admin)
  @Patch(':bookingId')
  updateBooking(
    @Param('bookingId') bookingId: string,
    @Body() updateBookingDto: UpdateBookingDto
  ) {
    return this.bookingsService.updateStatus(bookingId, updateBookingDto);
  }

  /* 
  "FR-26: The system must allow Admins to change the status of a booking (for example, approve or cancel it)."
  Cancel == delete, so I only made the admin able to do that
  */
  @Roles(user_type.Admin)
  @Delete(':bookingId')
  removeBooking(@Param('bookingId') bookingId: string) {
    return this.bookingsService.remove(bookingId);
  }
}
