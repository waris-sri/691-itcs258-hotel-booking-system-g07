// import { Injectable } from '@nestjs/common';
import { Injectable, Logger, HttpException } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class AppService {
  constructor(
    private readonly database: DatabaseService,
    private readonly prisma: PrismaService,
  ) {}

  private readonly logger = new Logger('UsersService');

  getHello(): string {
    return 'Hello World!';
  }

  async health() {
    this.logger.log(`Health Check`);
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', database: 'connected', framework: 'nestjs' };
    } catch {
      throw new HttpException(
        { status: 'error', database: 'unavailable', framework: 'nestjs' },
        503,
      );
    }
  }
}
