import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { NotificationsService } from './notifications.service';
import { CreateNotificationDto } from './dto/create-notification.dto';
import { UpdateNotificationDto } from './dto/update-notification.dto';
import { NotificationEntity } from './entities/notification.entity';
import { JwtAuthGuard } from '../../auth/guards/jwt.auth.guard';
import { RolesGuard } from '../../auth/guards/roles.guard';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Post()
  @ApiOperation({ summary: 'Create and dispatch a new notification event' })
  @ApiResponse({
    status: 201,
    description: 'Notification created successfully.',
    type: NotificationEntity,
  })
  @ApiResponse({ status: 400, description: 'Bad Request.' })
  create(@Body() createNotificationDto: CreateNotificationDto) {
    return this.notificationsService.create(createNotificationDto);
  }

  @Get()
  @ApiOperation({ summary: 'Retrieve all notification events' })
  @ApiResponse({
    status: 200,
    description: 'List of notification events.',
    type: [NotificationEntity],
  })
  findAll() {
    return this.notificationsService.findAll();
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get notification event by ID' })
  @ApiParam({
    name: 'id',
    description: 'Notification Event ID',
    example: 'N001',
  })
  @ApiResponse({
    status: 200,
    description: 'Notification details found.',
    type: NotificationEntity,
  })
  @ApiResponse({ status: 404, description: 'Notification not found.' })
  findOne(@Param('id') id: string) {
    return this.notificationsService.findOne(id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Update notification event status or content' })
  @ApiParam({
    name: 'id',
    description: 'Notification Event ID',
    example: 'N001',
  })
  @ApiResponse({
    status: 200,
    description: 'Notification updated successfully.',
    type: NotificationEntity,
  })
  @ApiResponse({ status: 404, description: 'Notification not found.' })
  update(
    @Param('id') id: string,
    @Body() updateNotificationDto: UpdateNotificationDto
  ) {
    return this.notificationsService.update(id, updateNotificationDto);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a notification event by ID' })
  @ApiParam({
    name: 'id',
    description: 'Notification Event ID',
    example: 'N001',
  })
  @ApiResponse({
    status: 200,
    description: 'Notification deleted successfully.',
  })
  @ApiResponse({ status: 404, description: 'Notification not found.' })
  remove(@Param('id') id: string) {
    return this.notificationsService.remove(id);
  }
}
