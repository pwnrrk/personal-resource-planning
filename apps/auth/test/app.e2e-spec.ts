import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { JwtService } from '@nestjs/jwt';
import { CommonModule, JwtAuthModule } from '@app/common';
import { AuthController } from './../src/auth.controller';
import { AuthService } from './../src/auth.service';

describe('AuthController (e2e)', () => {
  let app: INestApplication;
  let jwtService: JwtService;
  const authService = {
    register: jest.fn().mockResolvedValue({
      accessToken: 'access-token',
      refreshToken: 'refresh-token',
    }),
    login: jest.fn(),
    refresh: jest.fn(),
    logout: jest.fn(),
    getAccount: jest.fn().mockResolvedValue({
      id: 'user-123',
      email: 'person@example.com',
    }),
  };

  beforeEach(async () => {
    process.env.JWT_ACCESS_SECRET = 'e2e-access-secret';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [CommonModule, JwtAuthModule],
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: authService,
        },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('/v1/auth');
    await app.init();
    jwtService = app.get(JwtService);
  });

  it('allows public registration', () => {
    return request(app.getHttpServer())
      .post('/v1/auth/register')
      .send({
        email: 'person@example.com',
        password: 'a-secure-password',
      })
      .expect(201)
      .expect(({ body }) => {
        expect(body.accessToken).toBe('access-token');
      });
  });

  it('rejects /me without a bearer token', () => {
    return request(app.getHttpServer())
      .get('/v1/auth/me')
      .expect(401);
  });

  it('allows /me with a valid access token', async () => {
    const accessToken = await jwtService.signAsync(
      { sub: 'user-123', email: 'person@example.com' },
      { secret: process.env.JWT_ACCESS_SECRET, expiresIn: '15m' },
    );

    return request(app.getHttpServer())
      .get('/v1/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.id).toBe('user-123');
      });
  });

  afterEach(async () => {
    await app.close();
  });
});
