import { Module } from '@nestjs/common';
import { LedgerController } from './ledger.controller';
import { LedgerService } from './ledger.service';

@Module({
  imports: [],
  controllers: [LedgerController],
  providers: [LedgerService],
})
export class LedgerModule {}
