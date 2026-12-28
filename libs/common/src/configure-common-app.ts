import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Logger } from 'nestjs-pino';

export function configureCommonApp(
  app: Pick<INestApplication, 'get' | 'useLogger' | 'useGlobalPipes'>,
): void {
  app.useLogger(app.get(Logger));
  app.useGlobalPipes(new ValidationPipe({ transform: true, whitelist: true }));
}
