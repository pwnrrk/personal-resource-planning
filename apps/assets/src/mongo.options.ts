import { ConfigService } from '@nestjs/config';
import { MongooseModuleOptions } from '@nestjs/mongoose';

export function getMongoOptions(config: ConfigService): MongooseModuleOptions {
  const uri = config.getOrThrow<string>('MONGODB_URI');
  if (!uri.trim()) {
    throw new Error('MONGODB_URI must not be empty');
  }

  return { uri };
}
