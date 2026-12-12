import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import type { PatchTask, PostTask, PutTask } from './entity/task.entity.js';
import { TasksService } from './tasks.service.js';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  getTasksByStatus(@Query('status') status?: string) {
    return this.tasksService.getTasksByStatus(status);
  }

  @Get('stats')
  getStats() {
    return this.tasksService.getStats();
  }

  @Get(':id')
  getTaskByID(@Param('id') id: string) {
    return this.tasksService.getTaskByID(id);
  }

  @Post()
  createTask(@Body() taskData: PostTask) {
    return this.tasksService.createTask(taskData);
  }

  @Delete(':id')
  @HttpCode(204)
  deleteTask(@Param('id') id: string) {
    this.tasksService.deleteTask(id);
  }

  @Patch(':id')
  updatePartiallyTask(@Param('id') id: string, @Body() taskData: PatchTask) {
    return this.tasksService.updateTask(id, taskData);
  }

  @Put(':id')
  updateTask(@Param('id') id: string, @Body() taskData: PutTask) {
    return this.tasksService.updateTask(id, taskData);
  }
}
