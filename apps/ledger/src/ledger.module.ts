import { Module } from '@nestjs/common';
import { CommonModule } from '@app/common';
import { LedgerPersistenceModule } from './ledger-persistence.module';
import { LedgerController } from './ledger.controller';
import { LedgerService } from './ledger.service';

@Module({
  imports: [CommonModule, LedgerPersistenceModule],
  controllers: [LedgerController],
  providers: [LedgerService],
})
export class LedgerModule {}
