import { NestFactory } from '@nestjs/core';
import { configureCommonApp } from '@app/common';
import { TaskModule } from './task.module';

async function bootstrap() {
  const app = await NestFactory.create(TaskModule, { bufferLogs: true });
  configureCommonApp(app);
  app.setGlobalPrefix('/v1/task');
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
