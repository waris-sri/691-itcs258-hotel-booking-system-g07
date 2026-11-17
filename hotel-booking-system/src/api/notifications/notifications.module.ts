import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  Module,
  NestInterceptor,
} from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { Request } from 'express';
import { Observable, mergeMap } from 'rxjs';
import { AuthModule } from '../../auth/auth.module';
import { PrismaModule } from '../../prisma/prisma.module';
import { PrismaService } from '../../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { NotificationsController } from './notifications.controller';
import { NotificationsService } from './notifications.service';

/**
 * Records a notification event whenever a booking is created (POST /bookings),
 * updated to Cancelled (PATCH /bookings/:id), or deleted (DELETE /bookings/:id) successfully.
 */
@Injectable()
class BookingEventsInterceptor implements NestInterceptor {
  private readonly logger = new Logger('BookingEvents');

  constructor(
    private readonly notifications: NotificationsService,
    private readonly prisma: PrismaService
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context
      .switchToHttp()
      .getRequest<Request & { user?: { user_id?: string } }>();
    const path = req.path.replace(/\/+$/, '');
    const parts = path.split('/').filter(Boolean);

    const isCreate = req.method === 'POST' && path === '/bookings';
    const isDelete =
      req.method === 'DELETE' && parts.length === 2 && parts[0] === 'bookings';
    const isPatch =
      req.method === 'PATCH' && parts.length === 2 && parts[0] === 'bookings';

    if (!isCreate && !isDelete && !isPatch) return next.handle();

    return next.handle().pipe(
      mergeMap(async (data: any) => {
        const booking = data?.data ?? data; // works whether or not the response is already wrapped
        if (booking?.booking_id) {
          const isCancelled =
            isDelete ||
            (isPatch &&
              (req.body?.status === 'Cancelled' ||
                booking.status === 'Cancelled'));

          if (isCreate || isCancelled) {
            try {
              await this.notifications.record(
                this.prisma,
                isCreate ? 'Created' : 'Cancelled',
                {
                  ...booking,
                  user_id:
                    booking.user_id ??
                    (isCreate ? req.user?.user_id : null) ??
                    null,
                },
                !isDelete
              );
            } catch (e) {
              this.logger.error(
                `Could not record booking event: ${(e as Error).message}`
              );
            }
          }
        }
        return data;
      })
    );
  }
}

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    UsersService, // needed by JwtAuthGuard (same as RoomsModule)
    { provide: APP_INTERCEPTOR, useClass: BookingEventsInterceptor },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
