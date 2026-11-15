import {
  Body,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  INestApplication,
  Logger,
  Patch,
  Post,
} from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Type } from 'class-transformer';
import { IsNotEmpty, IsString, ValidateNested } from 'class-validator';
import request from 'supertest';
import {
  ResponseMessage,
  SystemBehaviorModule,
} from '../src/api/system-behavior/system-behavior.module';

/** Test-only DTOs/controller used to exercise the global pipe, filter and interceptor. */
class AddressDto {
  @IsString()
  @IsNotEmpty()
  city!: string;
}

class TestDto {
  @IsString()
  @IsNotEmpty()
  room_id!: string;

  @ValidateNested()
  @Type(() => AddressDto)
  address!: AddressDto;
}

const prismaError = (code: string) => Object.assign(new Error('prisma'), { code });

@Controller()
class TestController {
  // --- success messages (generated from method + path) ---
  @Get('bookings')
  listBookings() {
    return [{ booking_id: 'B1' }];
  }

  @Post('bookings')
  createBooking(@Body() dto: TestDto) {
    return dto;
  }

  @Patch('rooms/1')
  updateRoom() {
    return { room_id: 'R1' };
  }

  @Delete('bookings/1')
  cancelBooking() {
    return { booking_id: 'B1' };
  }

  @Delete('rooms/1')
  deleteRoom() {
    return { room_id: 'R1' };
  }

  @Post('auth/login')
  login() {
    return { token: 't' };
  }

  @Post('auth/register')
  register() {
    return { user_id: 'U1' };
  }

  @Get('custom')
  @ResponseMessage('My custom message.')
  custom() {
    return { ok: true };
  }

  // --- GET returning nothing => 404 ---
  @Get('rooms/missing')
  missingRoom() {
    return null;
  }

  @Get('rooms/undefined')
  undefinedRoom() {
    return undefined;
  }

  // --- error cases ---
  @Get('forbidden')
  forbidden() {
    throw new ForbiddenException('You shall not pass');
  }

  @Get('prisma/not-found')
  prismaNotFound() {
    throw prismaError('P2025');
  }

  @Get('prisma/duplicate')
  prismaDuplicate() {
    throw prismaError('P2002');
  }

  @Get('prisma/linked')
  prismaLinked() {
    throw prismaError('P2003');
  }

  @Get('boom')
  boom() {
    throw new Error('secret internal details: password=hunter2');
  }
}

describe('System Behavior - global pipe, filter & interceptor (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    // keep test output clean: the filter logs unexpected errors
    jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);

    const moduleRef = await Test.createTestingModule({
      imports: [SystemBehaviorModule],
      controllers: [TestController],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
    jest.restoreAllMocks();
  });

  describe('ResponseInterceptor (success envelope)', () => {
    it('wraps a GET as { success, message, data }', async () => {
      const res = await request(app.getHttpServer()).get('/bookings').expect(200);

      expect(res.body).toEqual({
        success: true,
        message: 'Booking data retrieved successfully.',
        data: [{ booking_id: 'B1' }],
      });
    });

    it('generates "created" message for POST', async () => {
      const res = await request(app.getHttpServer())
        .post('/bookings')
        .send({ room_id: 'R1', address: { city: 'Bangkok' } })
        .expect(201);

      expect(res.body.message).toBe('Booking created successfully.');
    });

    it('generates "updated" message for PATCH', async () => {
      const res = await request(app.getHttpServer()).patch('/rooms/1').expect(200);

      expect(res.body.message).toBe('Room updated successfully.');
    });

    it('says "cancelled" for DELETE on bookings', async () => {
      const res = await request(app.getHttpServer()).delete('/bookings/1').expect(200);

      expect(res.body.message).toBe('Booking cancelled successfully.');
    });

    it('says "deleted" for DELETE on other resources', async () => {
      const res = await request(app.getHttpServer()).delete('/rooms/1').expect(200);

      expect(res.body.message).toBe('Room deleted successfully.');
    });

    it('uses special messages for login and register', async () => {
      const login = await request(app.getHttpServer()).post('/auth/login').expect(201);
      const register = await request(app.getHttpServer()).post('/auth/register').expect(201);

      expect(login.body.message).toBe('Login successful.');
      expect(register.body.message).toBe('Registered successfully.');
    });

    it('prefers a custom @ResponseMessage over the generated one', async () => {
      const res = await request(app.getHttpServer()).get('/custom').expect(200);

      expect(res.body.message).toBe('My custom message.');
    });

    it('turns a GET that returns null into a 404', async () => {
      const res = await request(app.getHttpServer()).get('/rooms/missing').expect(404);

      expect(res.body).toMatchObject({
        success: false,
        statusCode: 404,
        message: 'Room not found.',
      });
    });

    it('turns a GET that returns undefined into a 404', async () => {
      await request(app.getHttpServer()).get('/rooms/undefined').expect(404);
    });
  });

  describe('ValidationPipe', () => {
    it('returns 400 with a summary and a field-level errors list', async () => {
      const res = await request(app.getHttpServer()).post('/bookings').send({}).expect(400);

      expect(res.body.success).toBe(false);
      expect(res.body.statusCode).toBe(400);
      expect(res.body.message).toMatch(/^Invalid or incomplete data\. /);
      expect(res.body.message).toContain('room_id');
      expect(res.body.errors.map((e: { field: string }) => e.field)).toContain('room_id');
    });

    it('reports nested field paths like "address.city"', async () => {
      const res = await request(app.getHttpServer())
        .post('/bookings')
        .send({ room_id: 'R1', address: {} })
        .expect(400);

      expect(res.body.errors.map((e: { field: string }) => e.field)).toContain('address.city');
    });

    it('strips unknown properties (whitelist)', async () => {
      const res = await request(app.getHttpServer())
        .post('/bookings')
        .send({ room_id: 'R1', address: { city: 'Bangkok' }, hacker: 'x' })
        .expect(201);

      expect(res.body.data.hacker).toBeUndefined();
      expect(res.body.data.room_id).toBe('R1');
    });
  });

  describe('AllExceptionsFilter (uniform error body)', () => {
    it('formats HttpExceptions with status, message, path and timestamp', async () => {
      const res = await request(app.getHttpServer()).get('/forbidden').expect(403);

      expect(res.body).toMatchObject({
        success: false,
        statusCode: 403,
        message: 'You shall not pass',
        path: '/forbidden',
      });
      expect(new Date(res.body.timestamp).toString()).not.toBe('Invalid Date');
    });

    it('returns 404 for unknown routes in the same format', async () => {
      const res = await request(app.getHttpServer()).get('/no-such-route').expect(404);

      expect(res.body.success).toBe(false);
      expect(res.body.statusCode).toBe(404);
    });

    it('maps Prisma P2025 to 404', async () => {
      const res = await request(app.getHttpServer()).get('/prisma/not-found').expect(404);

      expect(res.body.message).toBe('The requested record was not found.');
    });

    it('maps Prisma P2002 to 409', async () => {
      const res = await request(app.getHttpServer()).get('/prisma/duplicate').expect(409);

      expect(res.body.message).toBe('A record with these details already exists.');
    });

    it('maps Prisma P2003 to 409', async () => {
      const res = await request(app.getHttpServer()).get('/prisma/linked').expect(409);

      expect(res.body.message).toBe(
        'This record is linked to other data (or the referenced record does not exist).',
      );
    });

    it('hides internal details on unexpected errors (500)', async () => {
      const res = await request(app.getHttpServer()).get('/boom').expect(500);

      expect(res.body.statusCode).toBe(500);
      expect(res.body.message).toBe('Something went wrong on our side. Please try again later.');
      expect(JSON.stringify(res.body)).not.toContain('hunter2');
    });
  });
});