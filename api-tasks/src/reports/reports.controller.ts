import { Controller, Get } from '@nestjs/common';
import { TasksService } from '../tasks/tasks.service.js';
import { Roles } from '../decorators/roles.decorator.js';

@Controller('reports')
export class ReportsController {
  constructor(private readonly tasksService: TasksService) {}

  @Get('summary')
  @Roles(['admin'])
  getSummary() {
    return this.tasksService.getStats();
  }
}
