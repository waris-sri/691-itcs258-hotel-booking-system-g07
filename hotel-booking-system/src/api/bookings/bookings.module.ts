import { Module } from '@nestjs/common';
import { BookingsService } from './bookings.service';
import { BookingsController } from './bookings.controller';
import { AuthModule } from '../../auth/auth.module';
import { PrismaService } from 'src/prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { RoomService } from '../rooms/rooms.service';

@Module({
  imports: [AuthModule, PrismaModule], 
  controllers: [BookingsController],
  providers: [BookingsService, PrismaService, RoomService, UsersService],
})
export class BookingsModule {}