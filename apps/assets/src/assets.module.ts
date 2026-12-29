import { Module } from '@nestjs/common';
import { CommonModule, JwtAuthModule } from '@app/common';
import { AssetsPersistenceModule } from './assets-persistence.module';
import { AssetsController } from './assets.controller';
import { AssetsService } from './assets.service';

@Module({
  imports: [CommonModule, JwtAuthModule, AssetsPersistenceModule],
  controllers: [AssetsController],
  providers: [AssetsService],
})
export class AssetsModule {}
