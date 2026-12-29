import { Module } from '@nestjs/common';
import { CommonModule, JwtAuthModule } from '@app/common';
import { LedgerPersistenceModule } from './ledger-persistence.module';
import { LedgerController } from './ledger.controller';
import { LedgerService } from './ledger.service';

@Module({
  imports: [CommonModule, JwtAuthModule, LedgerPersistenceModule],
  controllers: [LedgerController],
  providers: [LedgerService],
})
export class LedgerModule {}
