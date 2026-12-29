import { APP_GUARD } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { JwtAuthGuard } from './jwt-auth.guard';
import { JwtAuthModule } from './jwt-auth.module';
import { AppModule } from '../../../../apps/prp-core/src/app.module';
import { AssetsModule } from '../../../../apps/assets/src/assets.module';
import { AuthModule } from '../../../../apps/auth/src/auth.module';
import { CalendarModule } from '../../../../apps/calendar/src/calendar.module';
import { LedgerModule } from '../../../../apps/ledger/src/ledger.module';
import { TaskModule } from '../../../../apps/task/src/task.module';
import { SecretVaultModule } from '../../../../apps/secret-vault/src/secret-vault.module';

describe('JwtAuthModule', () => {
  it('registers JwtAuthGuard as the application guard', async () => {
    process.env.JWT_ACCESS_SECRET = 'test-access-secret';
    const testingModule = await Test.createTestingModule({
      imports: [JwtAuthModule],
    }).compile();

    expect(testingModule.get(JwtAuthGuard)).toBeInstanceOf(JwtAuthGuard);
    const providers = Reflect.getMetadata(
      'providers',
      JwtAuthModule,
    ) as unknown[];
    expect(providers).toContainEqual({
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    });
  });

  it.each([
    AppModule,
    AssetsModule,
    AuthModule,
    CalendarModule,
    LedgerModule,
    TaskModule,
    SecretVaultModule,
  ])('imports JwtAuthModule in %p', (applicationModule) => {
    const imports = Reflect.getMetadata(
      'imports',
      applicationModule,
    ) as unknown[];

    expect(imports).toContain(JwtAuthModule);
  });
});
