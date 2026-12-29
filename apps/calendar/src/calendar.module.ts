import { Module } from '@nestjs/common';
import { CommonModule, JwtAuthModule } from '@app/common';
import { CalendarController } from './calendar.controller';
import { CalendarService } from './calendar.service';

@Module({
  imports: [CommonModule, JwtAuthModule],
  controllers: [CalendarController],
  providers: [CalendarService],
})
export class CalendarModule {}
