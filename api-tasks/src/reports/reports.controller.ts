import { Controller, Get } from '@nestjs/common';
import { TasksService } from '../tasks/tasks.service.js';

@Controller('reports')
export class ReportsController {
  constructor(private readonly tasksService: TasksService) {}

  @Get('summary')
  getSummary() {
    return this.tasksService.getStats();
  }
}
