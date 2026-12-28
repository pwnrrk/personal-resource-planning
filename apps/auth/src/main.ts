import { NestFactory } from '@nestjs/core';
import { configureCommonApp } from '@app/common';
import { AuthModule } from './auth.module';

async function bootstrap() {
  const app = await NestFactory.create(AuthModule, { bufferLogs: true });
  configureCommonApp(app);
  app.setGlobalPrefix('/v1/auth');
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
