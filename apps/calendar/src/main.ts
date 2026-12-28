import { NestFactory } from '@nestjs/core';
import { configureCommonApp } from '@app/common';
import { CalendarModule } from './calendar.module';

async function bootstrap() {
  const app = await NestFactory.create(CalendarModule, { bufferLogs: true });
  configureCommonApp(app);
  app.setGlobalPrefix('/v1/calendar');
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
