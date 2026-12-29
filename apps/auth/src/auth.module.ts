import { Module } from '@nestjs/common';
import { CommonModule, JwtAuthModule } from '@app/common';
import { AuthPersistenceModule } from './auth-persistence.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
  imports: [CommonModule, JwtAuthModule, AuthPersistenceModule],
  controllers: [AuthController],
  providers: [AuthService],
})
export class AuthModule {}
