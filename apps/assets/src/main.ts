import { NestFactory } from '@nestjs/core';
import { configureCommonApp } from '@app/common';
import { AssetsModule } from './assets.module';

async function bootstrap() {
  const app = await NestFactory.create(AssetsModule, { bufferLogs: true });
  configureCommonApp(app);
  app.setGlobalPrefix('/v1/asset');
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
