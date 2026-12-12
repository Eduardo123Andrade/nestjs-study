import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { TasksModule } from './tasks/tasks.module.js';
import { ReportsModule } from './reports/reports.module.js';

@Module({
  imports: [TasksModule, ReportsModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
