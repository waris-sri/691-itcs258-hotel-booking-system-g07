import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

import { PrismaModule } from 'src/prisma/prisma.module';
import { UsersModule } from './api/users/users.module';
import { RoomModule } from './api/room/room.module';

@Module({
  imports: [PrismaModule, UsersModule, RoomModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
