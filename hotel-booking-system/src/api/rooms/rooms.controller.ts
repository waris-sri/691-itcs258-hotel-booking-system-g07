import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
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
import { RoomsService } from './rooms.service';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { SearchRoomsQueryDto } from './dto/search-rooms-query.dto';
import { Room } from './entities/room.entity';
import { JwtAuthGuard } from '../../auth/guards/jwt.auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { Roles } from '../../auth/guards/roles.decorator';
import { user_type } from '@prisma/client';
import { Throttle } from '@nestjs/throttler';
import { CacheInterceptor } from '@nestjs/cache-manager';
import { Public } from '../../auth/guards/public.decorator';

@ApiTags('Rooms')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('rooms')
@UseInterceptors(CacheInterceptor)
@Throttle({ default: { limit: 200, ttl: 10 * 60 * 1000 } })
export class RoomsController {
  constructor(private readonly roomsService: RoomsService) {}

  @Roles(user_type.Admin)
  @Post()
  @ApiOperation({ summary: 'Create a new room' })
  @ApiBody({
    type: CreateRoomDto,
    description: 'Details of the room to create',
  })
  @ApiResponse({
    status: 201,
    description: 'Room created successfully.',
    type: Room,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Room cannot be created.',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Requires Admin role.' })
  create(@Body() createRoomDto: CreateRoomDto) {
    return this.roomsService.create(createRoomDto);
  }

  @Public()
  @Get()
  @ApiOperation({
    summary: 'Retrieve all rooms or search with filter criteria',
  })
  @ApiResponse({ status: 200, description: 'List of rooms.', type: [Room] })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Invalid query parameters.',
  })
  findAll(@Query() query?: SearchRoomsQueryDto) {
    return this.roomsService.findAll(query);
  }

  @Public()
  @Get('search')
  @ApiOperation({
    summary:
      'Search for available rooms based on date range, capacity, price, and room name',
  })
  @ApiResponse({
    status: 200,
    description: 'List of available rooms matching search criteria.',
    type: [Room],
  })
  @ApiResponse({
    status: 400,
    description:
      'Bad Request - Invalid date range, capacity, or price parameters.',
  })
  search(@Query() query: SearchRoomsQueryDto) {
    return this.roomsService.searchAvailableRooms(query);
  }

  @Roles(user_type.Regular, user_type.Admin)
  @Get('active')
  @ApiOperation({ summary: 'Retrieve all active rooms' })
  @ApiResponse({
    status: 200,
    description: 'List of active rooms.',
    type: [Room],
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden - Requires Regular or Admin role.',
  })
  @ApiResponse({ status: 404, description: 'No active room available.' })
  findActive() {
    return this.roomsService.findActive();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get room by ID' })
  @ApiParam({
    name: 'id',
    description: 'Room unique identifier',
    example: 'R001',
  })
  @ApiResponse({
    status: 200,
    description: 'Room found successfully.',
    type: Room,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({ status: 404, description: 'Room not found.' })
  findOne(@Param('id') id: string) {
    return this.roomsService.findOne(id);
  }

  @Roles(user_type.Admin)
  @Patch(':id')
  @ApiOperation({ summary: 'Update room by ID' })
  @ApiParam({
    name: 'id',
    description: 'Room unique identifier',
    example: 'R001',
  })
  @ApiBody({
    type: UpdateRoomDto,
    description: 'Details of the room to update',
  })
  @ApiResponse({
    status: 200,
    description: 'Room updated successfully.',
    type: Room,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad Request - Room update failed.',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Requires Admin role.' })
  @ApiResponse({ status: 404, description: 'Room not found.' })
  update(@Param('id') id: string, @Body() updateRoomDto: UpdateRoomDto) {
    return this.roomsService.update(id, updateRoomDto);
  }

  @Roles(user_type.Admin)
  @Delete(':id')
  @ApiOperation({ summary: 'Delete room by ID' })
  @ApiParam({
    name: 'id',
    description: 'Room unique identifier',
    example: 'R001',
  })
  @ApiResponse({
    status: 200,
    description: 'Room deleted successfully.',
    type: Room,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Requires Admin role.' })
  @ApiResponse({ status: 404, description: 'Room not found.' })
  remove(@Param('id') id: string) {
    return this.roomsService.remove(id);
  }

  @Roles(user_type.Admin)
  @Patch('deactivate/:id')
  @ApiOperation({ summary: 'Deactivate room by ID' })
  @ApiParam({
    name: 'id',
    description: 'Room unique identifier',
    example: 'R001',
  })
  @ApiResponse({
    status: 200,
    description: 'Room deactivated successfully.',
    type: Room,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Requires Admin role.' })
  @ApiResponse({ status: 404, description: 'Room not found.' })
  deactivate(@Param('id') id: string) {
    return this.roomsService.deactivate(id);
  }

  @Roles(user_type.Admin)
  @Patch('activate/:id')
  @ApiOperation({ summary: 'Activate room by ID' })
  @ApiParam({
    name: 'id',
    description: 'Room unique identifier',
    example: 'R001',
  })
  @ApiResponse({
    status: 200,
    description: 'Room activated successfully.',
    type: Room,
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized - Missing or invalid token.',
  })
  @ApiResponse({ status: 403, description: 'Forbidden - Requires Admin role.' })
  @ApiResponse({ status: 404, description: 'Room not found.' })
  activate(@Param('id') id: string) {
    return this.roomsService.activate(id);
  }
}
