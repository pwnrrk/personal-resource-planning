import { ConfigService } from '@nestjs/config';
import { getPostgresOptions } from './postgres.options';

describe('getPostgresOptions', () => {
  it('uses the required PostgreSQL URL without enabling synchronization', () => {
    expect(
      getPostgresOptions(
        new ConfigService({
          DATABASE_URL: 'postgres://localhost:5432/ledger',
        }),
      ),
    ).toMatchObject({
      type: 'postgres',
      url: 'postgres://localhost:5432/ledger',
      synchronize: false,
      autoLoadEntities: true,
    });
  });

  it.each([undefined, '', '   '])(
    'rejects a missing or blank PostgreSQL URL (%s)',
    (url) => {
      const config = new ConfigService(
        url === undefined ? {} : { DATABASE_URL: url },
      );

      expect(() => getPostgresOptions(config)).toThrow('DATABASE_URL');
    },
  );
});
