import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import {
  AuthPersistenceModule,
  createAuthTypeOrmOptions,
} from './auth-persistence.module';
import { User } from './user.entity';
import { RefreshSession } from './refresh-session.entity';

describe('AuthPersistenceModule', () => {
  it('creates PostgreSQL options with synchronization disabled', () => {
    const options = createAuthTypeOrmOptions(
      'postgres://auth:secret@localhost:5432/prp',
    ) as TypeOrmModuleOptions;

    expect(options.type).toBe('postgres');
    expect(options.url).toBe(
      'postgres://auth:secret@localhost:5432/prp',
    );
    expect(options.synchronize).toBe(false);
    expect(options.autoLoadEntities).toBe(true);
    expect(options.migrationsRun).toBe(true);
  });

  it('rejects a missing database URL', () => {
    expect(() => createAuthTypeOrmOptions(undefined)).toThrow(
      'AUTH_DATABASE_URL is required',
    );
  });

  it('exports auth persistence entities', () => {
    expect(Reflect.getMetadata('imports', AuthPersistenceModule)).toBeDefined();
    expect(User).toBeDefined();
    expect(RefreshSession).toBeDefined();
  });
});
