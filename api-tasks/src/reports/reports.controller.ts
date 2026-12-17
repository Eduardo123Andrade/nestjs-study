import { Controller, Get } from '@nestjs/common';
import { TasksService } from '../tasks/tasks.service.js';
import { Public } from '../decorators/public.decorator.js';

@Controller('reports')
@Public()
export class ReportsController {
  constructor(private readonly tasksService: TasksService) {}

  @Get('summary')
  getSummary() {
    return this.tasksService.getStats();
  }
}
