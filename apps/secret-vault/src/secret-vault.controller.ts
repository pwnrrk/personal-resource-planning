import { Controller, Get } from '@nestjs/common';
import { SecretVaultService } from './secret-vault.service';

@Controller()
export class SecretVaultController {
  constructor(private readonly secretVaultService: SecretVaultService) {}

  @Get()
  getHello(): string {
    return this.secretVaultService.getHello();
  }
}
