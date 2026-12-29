import { Module } from '@nestjs/common';
import { CommonModule, JwtAuthModule } from '@app/common';
import { TaskController } from './task.controller';
import { TaskService } from './task.service';

@Module({
  imports: [CommonModule, JwtAuthModule],
  controllers: [TaskController],
  providers: [TaskService],
})
export class TaskModule {}
