import { INestApplication, Module } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { LedgerPersistenceModule } from './../src/ledger-persistence.module';
import { LedgerModule } from './../src/ledger.module';

@Module({})
class NoDatabaseModule {}

describe('LedgerController (e2e)', () => {
  let app: INestApplication;

  beforeEach(async () => {
    const moduleFixture = await Test.createTestingModule({
      imports: [LedgerModule],
    })
      .overrideModule(LedgerPersistenceModule)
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
