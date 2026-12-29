import { NestFactory } from '@nestjs/core';
import { configureCommonApp } from '@app/common';
import { SecretVaultModule } from './secret-vault.module';

async function bootstrap() {
  const app = await NestFactory.create(SecretVaultModule, { bufferLogs: true });
  configureCommonApp(app);
  app.setGlobalPrefix('/v1/secret-vault');
  await app.listen(process.env.port ?? 3000);
}
bootstrap();
