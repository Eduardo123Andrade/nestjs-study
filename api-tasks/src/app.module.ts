import { Module } from '@nestjs/common';
import { TasksModule } from './tasks/tasks.module.js';
import { ReportsModule } from './reports/reports.module.js';

@Module({
  imports: [TasksModule, ReportsModule],
})
export class AppModule {}
