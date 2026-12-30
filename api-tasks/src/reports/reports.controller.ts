import { Controller, Get } from '@nestjs/common';
import { CurrentUser } from '../decorators/current-user.decorator.js';
import { TasksService } from '../tasks/tasks.service.js';
import { type AuthenticatedUser } from '../types/express.js';

@Controller('reports')
export class ReportsController {
  constructor(private readonly tasksService: TasksService) {}

  @Get('summary')
  getSummary(@CurrentUser() user: AuthenticatedUser) {
    return this.tasksService.getStatsByUser(user.id);
  }
}
