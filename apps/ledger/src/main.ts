import { NestFactory } from '@nestjs/core';
import { LedgerModule } from './ledger.module';

async function bootstrap() {
  const app = await NestFactory.create(LedgerModule);
  app.setGlobalPrefix('/v1/ledger');
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
