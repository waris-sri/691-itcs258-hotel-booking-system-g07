import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

import { PrismaModule } from 'src/prisma/prisma.module';
import { UsersModule } from './api/users/users.module';
import { RoomModule } from './api/room/room.module';
// import { BookingsModule } from './api/bookings/bookings.module';
// import { NotificationsModule } from './api/notifications/notifications.module';
// import { SearchAndFiltersModule } from './api/search-and-filters/search-and-filters.module';
// import { SystemBehaviorModule } from './api/system-behavior/system-behavior.module';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-yet';
import { BookingsModule } from './api/bookings/bookings.module';
import { existsSync } from 'fs';
import { SystemBehaviorModule } from './api/system-behavior/system-behavior.module';
import { NotificationsModule } from './api/notifications/notifications.module';
import { SearchAndFiltersModule } from './api/search-and-filters/search-and-filters.module';

@Module({
  imports: [
    PrismaModule,
    SystemBehaviorModule, // global validation pipe, error filter, response wrapper (FR-32/33/34)
    UsersModule,
    RoomModule,
    BookingsModule,
    NotificationsModule, // records booking created/cancelled events (FR-30/31)
    SearchAndFiltersModule, // room search by date range / capacity (FR-27/28/29)
    AuthModule,
    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: async () => ({
        store: await redisStore({
          socket: {
            host:
              existsSync('/.dockerenv') ||
              existsSync('/run/.containerenv') ||
              process.env.IS_DOCKER === 'true'
                ? process.env.REDIS_URL_DOCKER || 'hotel-redis'
                : process.env.REDIS_URL_LOCALHOST || 'localhost',
            port: Number(process.env.REDIS_PORT) || 6379,
          },
        }),
      }),
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 15 * 60 * 1000, // 15 minutes (seconds)
        limit: 100, // 100 requests per 15 minutes
      },
    ]),
    BookingsModule,
    SystemBehaviorModule,
    NotificationsModule,
    SearchAndFiltersModule,
  ],
  controllers: [AppController],
  providers: [AppService, Reflector, { provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
