import { NestFactory } from '@nestjs/core';
import { CalendarModule } from './calendar.module';

async function bootstrap() {
  const app = await NestFactory.create(CalendarModule);
  app.setGlobalPrefix('/v1/calendar');
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
