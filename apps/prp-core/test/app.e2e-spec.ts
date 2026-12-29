import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { JwtService } from '@nestjs/jwt';
import { AppModule } from './../src/app.module';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  let jwtService: JwtService;

  beforeEach(async () => {
    process.env.JWT_ACCESS_SECRET = 'e2e-access-secret';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    jwtService = app.get(JwtService);
  });

  it('/ (GET) rejects a missing access token', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(401);
  });

  it('/ (GET) accepts a valid access token', async () => {
    const accessToken = await jwtService.signAsync(
      { sub: 'user-123', email: 'person@example.com' },
      { secret: process.env.JWT_ACCESS_SECRET, expiresIn: '15m' },
    );

    return request(app.getHttpServer())
      .get('/')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200)
      .expect('Hello World!');
  });

  afterEach(async () => {
    await app.close();
  });
});
