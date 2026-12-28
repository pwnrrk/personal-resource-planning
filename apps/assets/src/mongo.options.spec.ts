import { ConfigService } from '@nestjs/config';
import { getMongoOptions } from './mongo.options';

describe('getMongoOptions', () => {
  it('uses the required MongoDB URI', () => {
    expect(
      getMongoOptions(
        new ConfigService({ MONGODB_URI: 'mongodb://localhost:27017/assets' }),
      ),
    ).toEqual({ uri: 'mongodb://localhost:27017/assets' });
  });

  it.each([undefined, '', '   '])(
    'rejects a missing or blank MongoDB URI (%s)',
    (uri) => {
      const config = new ConfigService(
        uri === undefined ? {} : { MONGODB_URI: uri },
      );

      expect(() => getMongoOptions(config)).toThrow('MONGODB_URI');
    },
  );
});
