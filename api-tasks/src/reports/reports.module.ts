import { Module } from '@nestjs/common';
import { ReportsController } from './reports.controller.js';
import { TasksModule } from '../tasks/tasks.module.js';

@Module({
  imports: [TasksModule],
  controllers: [ReportsController],
})
export class ReportsModule {}
