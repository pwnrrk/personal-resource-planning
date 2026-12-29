import { Module } from '@nestjs/common';
import {
  TypeOrmModule,
  TypeOrmModuleOptions,
} from '@nestjs/typeorm';
import { RefreshSession } from './refresh-session.entity';
import { CreateAuthTables20261229120000 } from './migrations/20261229120000-create-auth-tables';
import { User } from './user.entity';

export function createAuthTypeOrmOptions(
  url: string | undefined,
): TypeOrmModuleOptions {
  if (!url) {
    throw new Error('AUTH_DATABASE_URL is required');
  }

  return {
    type: 'postgres',
    url,
    synchronize: false,
    autoLoadEntities: true,
    migrations: [CreateAuthTables20261229120000],
    migrationsRun: true,
  };
}

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () =>
        createAuthTypeOrmOptions(process.env.AUTH_DATABASE_URL),
    }),
    TypeOrmModule.forFeature([User, RefreshSession]),
  ],
  exports: [TypeOrmModule],
})
export class AuthPersistenceModule {}
