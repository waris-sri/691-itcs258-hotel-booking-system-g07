import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { user_type } from '@prisma/client';
import { JwtAuthGuard } from '../../auth/guards/jwt.auth.guard';
import { Roles } from '../../auth/guards/roles.decorator';
import { RolesGuard } from '../../auth/guards/roles.guard';
import { ResponseMessage } from '../system-behavior/system-behavior.module';
import { NotificationsService } from './notifications.service';

// No CacheInterceptor here on purpose: notifications must always be fresh.
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notificationsService: NotificationsService) {}

  @Get('my-notifications')
  @ResponseMessage('Notifications retrieved successfully.')
  findMine(@Req() req) {
    return this.notificationsService.findForUser(req.user.user_id);
  }

  @Roles(user_type.Admin)
  @Get()
  @ResponseMessage('All notifications retrieved successfully.')
  findAll() {
    return this.notificationsService.findAll();
  }
}