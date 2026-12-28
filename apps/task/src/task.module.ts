import { Module } from '@nestjs/common';
import { CommonModule } from '@app/common';
import { TaskController } from './task.controller';
import { TaskService } from './task.service';

@Module({
  imports: [CommonModule],
  controllers: [TaskController],
  providers: [TaskService],
})
export class TaskModule {}
