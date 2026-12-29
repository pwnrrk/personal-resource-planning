import { Test, TestingModule } from '@nestjs/testing';
import { SecretVaultController } from './secret-vault.controller';
import { SecretVaultService } from './secret-vault.service';

describe('SecretVaultController', () => {
  let secretVaultController: SecretVaultController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [SecretVaultController],
      providers: [SecretVaultService],
    }).compile();

    secretVaultController = app.get<SecretVaultController>(SecretVaultController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(secretVaultController.getHello()).toBe('Hello World!');
    });
  });
});
