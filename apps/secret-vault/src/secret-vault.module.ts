import { Module } from '@nestjs/common';
import { CommonModule, JwtAuthModule } from '@app/common';
import { SecretVaultController } from './secret-vault.controller';
import { SecretVaultService } from './secret-vault.service';

@Module({
  imports: [CommonModule, JwtAuthModule],
  controllers: [SecretVaultController],
  providers: [SecretVaultService],
})
export class SecretVaultModule {}
