import { Test, TestingModule } from '@nestjs/testing';
import { LedgerController } from './ledger.controller';
import { LedgerService } from './ledger.service';

describe('LedgerController', () => {
  let ledgerController: LedgerController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [LedgerController],
      providers: [LedgerService],
    }).compile();

    ledgerController = app.get<LedgerController>(LedgerController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(ledgerController.getHello()).toBe('Hello World!');
    });
  });
});
