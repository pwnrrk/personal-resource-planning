import { Module } from '@nestjs/common';
import { CommonModule, JwtAuthModule } from '@app/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';

@Module({
  imports: [CommonModule, JwtAuthModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
