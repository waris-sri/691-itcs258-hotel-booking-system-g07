import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { AppService } from './app.service';

@ApiTags('Health')
@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  @ApiOperation({ summary: 'Welcome message' })
  @ApiResponse({ status: 200, description: 'Welcome greeting message.' })
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('/health')
  @ApiOperation({
    summary: 'System and database health check',
    description:
      'Verifies API operational status and database connectivity (FR-36)',
  })
  @ApiResponse({
    status: 200,
    description: 'System is healthy and database is connected.',
    schema: {
      example: {
        status: 'ok',
        database: 'connected',
        framework: 'nestjs',
      },
    },
  })
  @ApiResponse({
    status: 503,
    description: 'Service Unavailable - Database is disconnected.',
    schema: {
      example: {
        status: 'error',
        database: 'unavailable',
        framework: 'nestjs',
      },
    },
  })
  health() {
    return this.appService.health();
  }
}
