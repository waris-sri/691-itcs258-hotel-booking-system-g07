import { Module } from '@nestjs/common';
import { AuthModule } from '../../auth/auth.module';
import { PrismaModule } from '../../prisma/prisma.module';
import { UsersService } from '../users/users.service';
import { SearchAndFiltersController } from './search-and-filters.controller';
import { SearchAndFiltersService } from './search-and-filters.service';

@Module({
  imports: [AuthModule, PrismaModule],
  controllers: [SearchAndFiltersController],
  providers: [SearchAndFiltersService, UsersService], // UsersService is needed by JwtAuthGuard
})
export class SearchAndFiltersModule {}
