import { Injectable } from '@nestjs/common';

@Injectable()
export class SecretVaultService {
  getHello(): string {
    return 'Hello World!';
  }
}
