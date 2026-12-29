import { Module } from '@nestjs/common';
import { CommonModule } from '@app/common';
import { SecretVaultController } from './secret-vault.controller';
import { SecretVaultService } from './secret-vault.service';

@Module({
  imports: [CommonModule],
  controllers: [SecretVaultController],
  providers: [SecretVaultService],
})
export class SecretVaultModule {}
