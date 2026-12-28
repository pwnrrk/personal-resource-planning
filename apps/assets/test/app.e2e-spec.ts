import { INestApplication, Module } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AssetsPersistenceModule } from './../src/assets-persistence.module';
import { AssetsModule } from './../src/assets.module';

@Module({})
class NoDatabaseModule {}

describe('AssetsController (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AssetsModule],
    })
      .overrideModule(AssetsPersistenceModule)
      .useModule(NoDatabaseModule)
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('Hello World!');
  });

  afterEach(async () => {
    await app.close();
  });
});
