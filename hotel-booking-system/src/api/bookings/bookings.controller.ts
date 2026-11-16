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
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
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
@ApiTags('Bookings')
@ApiBearerAuth()
@Controller('bookings')
@Throttle({ default: { limit: 200, ttl: 10 * 60 * 1000 } })
export class BookingsController {
  constructor(private readonly bookingsService: BookingsService) {}

  @Roles(user_type.Regular)
  @Post()
  @ApiOperation({ summary: 'Create a booking for the authenticated user' })
  @ApiBody({
    type: CreateBookingDto,
    description: 'Booking room and stay dates',
  })
  @ApiResponse({
    status: 201,
    description: 'Booking created with Pending status.',
  })
  @ApiResponse({
    status: 400,
    description: 'Invalid booking details or date range.',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Requires Regular role.',
  })
  @ApiResponse({
    status: 409,
    description: 'The room is already booked for these dates.',
  })
  @ApiResponse({
    status: 503,
    description: 'Booking service is temporarily unavailable.',
  })
  createBooking(@Req() req: any, @Body() createBookingDto: CreateBookingDto) {
    return this.bookingsService.create(createBookingDto, req.user.user_id);
  }

  @Roles(user_type.Admin)
  @Get()
  @UseInterceptors(CacheInterceptor)
  @ApiOperation({ summary: 'Retrieve all bookings (Admin only)' })
  @ApiResponse({ status: 200, description: 'List of all bookings.' })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Requires Admin role.' })
  @ApiResponse({
    status: 503,
    description: 'Booking service is temporarily unavailable.',
  })
  findAllBookings() {
    return this.bookingsService.findAll();
  }

  @Roles(user_type.Regular, user_type.Admin)
  @Get('my-bookings')
  @ApiOperation({
    summary: 'Retrieve bookings owned by the authenticated user',
  })
  @ApiResponse({ status: 200, description: 'List of the caller’s bookings.' })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - User role is not permitted.',
  })
  @ApiResponse({
    status: 503,
    description: 'Booking service is temporarily unavailable.',
  })
  findMyBookings(@Req() req) {
    return this.bookingsService.findManyForUser(req.user.user_id);
  }

  @Roles(user_type.Regular, user_type.Admin)
  @Get('my-bookings/:bookingId') // detail (FR-24), service checks owner
  @ApiOperation({
    summary: 'Retrieve one booking owned by the authenticated user',
  })
  @ApiParam({ name: 'bookingId', description: 'Booking ID', example: 'B001' })
  @ApiResponse({ status: 200, description: 'Booking details.' })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - User role is not permitted.',
  })
  @ApiResponse({
    status: 404,
    description: 'Booking not found or not owned by the caller.',
  })
  @ApiResponse({
    status: 503,
    description: 'Booking service is temporarily unavailable.',
  })
  findOneBooking(@Req() req, @Param('bookingId') bookingId: string) {
    return this.bookingsService.findOneForUser(bookingId, req.user.user_id);
  }

  @Roles(user_type.Admin)
  @Get('booking/:bookingId')
  @ApiOperation({ summary: 'Retrieve any booking by ID (Admin only)' })
  @ApiParam({ name: 'bookingId', description: 'Booking ID', example: 'B001' })
  @ApiResponse({ status: 200, description: 'Booking details.' })
  @ApiResponse({ status: 403, description: 'Forbidden - Requires Admin role.' })
  @ApiResponse({ status: 404, description: 'Booking not found.' })
  findBookingById(@Param('bookingId') bookingId: string) {
    return this.bookingsService.findOneForUser(bookingId);
  }

  @Roles(user_type.Admin)
  @Get(':userId')
  @UseInterceptors(CacheInterceptor)
  @ApiOperation({
    summary: 'Retrieve bookings for a specified user (Admin only)',
  })
  @ApiParam({ name: 'userId', description: 'User ID', example: 'U001' })
  @ApiResponse({
    status: 200,
    description: 'List of bookings for the specified user.',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Requires Admin role.' })
  @ApiResponse({
    status: 503,
    description: 'Booking service is temporarily unavailable.',
  })
  findBookingsByUser(@Param('userId') userId: string) {
    return this.bookingsService.findManyForUser(userId);
  }

  @Roles(user_type.Admin, user_type.Regular)
  @Patch(':bookingId')
  @ApiOperation({
    summary: 'Update booking dates or status according to the caller’s role',
  })
  @ApiParam({ name: 'bookingId', description: 'Booking ID', example: 'B001' })
  @ApiBody({
    type: UpdateBookingDto,
    description: 'Fields to update on the booking',
  })
  @ApiResponse({ status: 200, description: 'Booking updated successfully.' })
  @ApiResponse({
    status: 400,
    description: 'Invalid date range or finalized booking.',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Caller cannot update this booking or status.',
  })
  @ApiResponse({ status: 404, description: 'Booking not found.' })
  @ApiResponse({
    status: 409,
    description: 'The room is already booked for these dates.',
  })
  @ApiResponse({
    status: 503,
    description: 'Booking service is temporarily unavailable.',
  })
  updateBooking(
    @Param('bookingId') bookingId: string,
    @Body() updateBookingDto: UpdateBookingDto,
    @Req() req: any
  ) {
    return this.bookingsService.updateBooking(
      bookingId,
      updateBookingDto,
      req.user
    );
  }

  @Roles(user_type.Admin)
  @Delete(':bookingId')
  @ApiOperation({ summary: 'Delete a booking (Admin only)' })
  @ApiParam({ name: 'bookingId', description: 'Booking ID', example: 'B001' })
  @ApiResponse({ status: 200, description: 'Booking deleted successfully.' })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Requires Admin role.' })
  @ApiResponse({ status: 404, description: 'Booking not found.' })
  @ApiResponse({
    status: 503,
    description: 'Booking service is temporarily unavailable.',
  })
  removeBooking(@Param('bookingId') bookingId: string) {
    return this.bookingsService.remove(bookingId);
  }
}
