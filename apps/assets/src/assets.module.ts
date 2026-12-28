import { Module } from '@nestjs/common';
import { CommonModule } from '@app/common';
import { AssetsPersistenceModule } from './assets-persistence.module';
import { AssetsController } from './assets.controller';
import { AssetsService } from './assets.service';

@Module({
  imports: [CommonModule, AssetsPersistenceModule],
  controllers: [AssetsController],
  providers: [AssetsService],
})
export class AssetsModule {}
