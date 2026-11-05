import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseService } from './database.service';

import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './api/users/users.module';
import { RoomModule } from './api/room/room.module';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_GUARD, Reflector } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-yet';
import { existsSync } from 'fs';

@Module({
  imports: [
    PrismaModule,
    UsersModule,
    RoomModule,
    AuthModule,
    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: async () => {
        if (process.env.NODE_ENV === 'test') {
          return {};
        }
        try {
          return {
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
          };
        } catch {
          return {};
        }
      },
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 15 * 60 * 1000, // 15 minutes (seconds)
        limit: 100, // 100 requests per 15 minutes
      },
    ]),
  ],
  controllers: [AppController],
  providers: [
    AppService,
    Reflector,
    DatabaseService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
