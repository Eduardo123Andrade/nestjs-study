import { Module } from '@nestjs/common';
import { TasksService } from './tasks.service.js';
import { TasksController } from './tasks.controller.js';
import { TasksRepository } from './tasks.repository.js';
import { TASK_REPOSITORY_TOKEN } from './interfaces/task-repository.interface.js';

@Module({
  controllers: [TasksController],
  providers: [
    TasksService,
    {
      provide: TASK_REPOSITORY_TOKEN,
      useClass: TasksRepository,
    },
  ],
  exports: [TasksService],
})
export class TasksModule {}
