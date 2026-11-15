import { Module } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { BookingsController } from './bookings.controller';
import { AuthModule } from '../../auth/auth.module';
import { PrismaModule } from '../../prisma/prisma.module';
import { UsersService } from '../users/users.service';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [BookingsController],
  providers: [BookingsService, UsersService], 
})
export class BookingsModule {}
