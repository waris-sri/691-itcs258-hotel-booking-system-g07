import { Injectable, Logger, Module, OnModuleDestroy } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseService } from './database.service';
import { PrismaModule } from 'src/prisma/prisma.module';
import { UsersModule } from './api/users/users.module';
import { RoomsModule } from './api/rooms/rooms.module';
import { BookingsModule } from './api/bookings/bookings.module';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { APP_FILTER, APP_GUARD, Reflector } from '@nestjs/core';
import { AuthModule } from './auth/auth.module';
import { CacheModule } from '@nestjs/cache-manager';
import { redisStore } from 'cache-manager-redis-yet';
import { existsSync } from 'fs';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { SearchAndFiltersModule } from './api/search-and-filters/search-and-filters.module';
import { NotificationsModule } from './api/notifications/notifications.module';

const logger = new Logger('AppModule');

/** Tracks the Redis client so it is closed on shutdown instead of leaking. */
let redisClient: { isOpen: boolean; quit: () => Promise<unknown> } | undefined;

@Injectable()
export class RedisCacheLifecycle implements OnModuleDestroy {
  async onModuleDestroy() {
    if (redisClient?.isOpen) {
      await redisClient.quit();
      redisClient = undefined;
    }
  }
}

@Module({
  imports: [
    PrismaModule,
    UsersModule,
    RoomsModule,
    BookingsModule,
    AuthModule,
    SearchAndFiltersModule,
    NotificationsModule,
    CacheModule.registerAsync({
      isGlobal: true,
      useFactory: async () => {
        try {
          const store = await redisStore({
            socket: {
              host:
                (
                  existsSync('/.dockerenv') ||
                  existsSync('/run/.containerenv') ||
                  process.env.IS_DOCKER === 'true'
                ) ?
                  process.env.REDIS_URL_DOCKER || 'hotel-redis'
                : process.env.REDIS_URL_LOCALHOST || 'localhost',
              port: Number(process.env.REDIS_PORT) || 6379,
              reconnectStrategy: (retries) =>
                retries >= 3 ? false : retries * 100,
            },
          });
          store.client.on('error', (error) => {
            logger.error(`Redis client error: ${error.message}`);
          });
          redisClient = store.client;
          return { store };
        } catch {
          logger.warn('Redis unavailable, falling back to in-memory cache');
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
    RedisCacheLifecycle,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
  ],
})
export class AppModule {}
