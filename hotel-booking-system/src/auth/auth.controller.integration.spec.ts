import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtModule, JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import { user_type } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { PrismaService } from '../prisma/prisma.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtAuthGuard } from './guards/jwt.auth.guard';
import { RolesGuard } from './guards/roles.guard';

describe('AuthController (Integration)', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  let passwordHash: string;
  const secret = 'auth-integration-test-secret';
  const prisma = {
    users: {
      findUnique: jest.fn(),
    },
  };

  beforeAll(async () => {
    passwordHash = await bcrypt.hash('password123', 4);
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [JwtModule.register({ secret })],
      controllers: [AuthController],
      providers: [AuthService, { provide: PrismaService, useValue: prisma }],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(RolesGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({ whitelist: true, transform: true })
    );
    jwtService = moduleFixture.get<JwtService>(JwtService);
    await app.init();
  });

  afterAll(async () => {
    if (app) {
      await app.close();
    }
  });

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.users.findUnique.mockResolvedValue({
      user_id: 'U001',
      email: 'guest@example.com',
      password: passwordHash,
      role: user_type.Regular,
    });
  });

  it('authenticates valid credentials and returns a verifiable JWT', async () => {
    const response = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'guest@example.com', password: 'password123' })
      .expect(201);

    expect(response.body.access_token).toEqual(expect.any(String));
    expect(jwtService.verify(response.body.access_token)).toMatchObject({
      sub: 'U001',
      role: user_type.Regular,
    });
  });

  it('rejects invalid credentials', async () => {
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'guest@example.com', password: 'wrong-password' })
      .expect(401);
  });
});
