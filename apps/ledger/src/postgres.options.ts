import { ConfigService } from '@nestjs/config';
import { TypeOrmModuleOptions } from '@nestjs/typeorm';

export function getPostgresOptions(
  config: ConfigService,
): TypeOrmModuleOptions {
  const url = config.getOrThrow<string>('DATABASE_URL');
  if (!url.trim()) {
    throw new Error('DATABASE_URL must not be empty');
  }

  return {
    type: 'postgres',
    url,
    autoLoadEntities: true,
    synchronize: false,
  };
}
