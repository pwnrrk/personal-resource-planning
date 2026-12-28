import { NestFactory } from '@nestjs/core';
import { AssetsModule } from './assets.module';

async function bootstrap() {
  const app = await NestFactory.create(AssetsModule);
  app.setGlobalPrefix('/v1/asset');
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
