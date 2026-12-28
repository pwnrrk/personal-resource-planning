import { Type } from 'class-transformer';
import { IsInt } from 'class-validator';
import {
  BadRequestException,
  INestApplication,
  ValidationPipe,
} from '@nestjs/common';
import { Logger, LoggerModule } from 'nestjs-pino';
import { Test, TestingModule } from '@nestjs/testing';
import * as common from './index';

class QuantityDto {
  @Type(() => Number)
  @IsInt()
  quantity!: number;
}

describe('configureCommonApp', () => {
  let testingModule: TestingModule;

  beforeEach(async () => {
    testingModule = await Test.createTestingModule({
      imports: [LoggerModule.forRoot({ pinoHttp: { level: 'silent' } })],
    }).compile();
  });

  afterEach(async () => {
    await testingModule.close();
  });

  it('installs Pino and a transforming, whitelisting validation pipe', async () => {
    const configure = Reflect.get(common, 'configureCommonApp');
    expect(typeof configure).toBe('function');
    if (typeof configure !== 'function') {
      return;
    }

    const logger = testingModule.get(Logger);
    let installedPipes: Parameters<INestApplication['useGlobalPipes']> = [];
    const app: Pick<INestApplication, 'get' | 'useLogger' | 'useGlobalPipes'> =
      {
        get: jest.fn().mockReturnValue(logger),
        useLogger: jest.fn(),
        useGlobalPipes: jest.fn(
          (...pipes: Parameters<INestApplication['useGlobalPipes']>) => {
            installedPipes = pipes;
          },
        ),
      };

    configure(app);

    expect(app.get).toHaveBeenCalledWith(Logger);
    expect(app.useLogger).toHaveBeenCalledWith(logger);

    const pipe = installedPipes[0];
    expect(pipe).toBeInstanceOf(ValidationPipe);
    if (!(pipe instanceof ValidationPipe)) {
      return;
    }

    const context = { type: 'body' as const, metatype: QuantityDto };
    await expect(
      pipe.transform({ quantity: '3', extra: 'removed' }, context),
    ).resolves.toEqual(expect.objectContaining({ quantity: 3 }));
    await expect(
      pipe.transform({ quantity: '3', extra: 'removed' }, context),
    ).resolves.not.toHaveProperty('extra');
    await expect(
      pipe.transform({ quantity: 'invalid' }, context),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});
