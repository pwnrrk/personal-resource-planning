import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { configureCommonApp } from '@app/common';
import { SecretVaultModule } from './../src/secret-vault.module';

describe('SecretVaultController (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [SecretVaultModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureCommonApp(app);
    app.setGlobalPrefix('/v1/secret-vault');
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/v1/secret-vault')
      .expect(200)
      .expect('Hello World!');
  });
});
