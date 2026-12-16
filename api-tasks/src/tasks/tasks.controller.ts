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
  UseGuards,
} from '@nestjs/common';
import { ApiKeyGuard } from '../guards/api-key.guard.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { FilterTaskStatusDto } from './dto/filter-task-status.dto.js';
import { ParamTaskIdDto } from './dto/param-task-id.dto.js';
import { PatchTaskDto } from './dto/patch-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { TasksService } from './tasks.service.js';

@Controller('tasks')
@UseGuards(ApiKeyGuard)
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  getTasksByStatus(@Query() { status }: FilterTaskStatusDto) {
    return this.tasksService.getTasksByStatus(status);
  }

  @Get('stats')
  getStats() {
    return this.tasksService.getStats();
  }

  @Get(':id')
  getTaskById(@Param() { id }: ParamTaskIdDto) {
    return this.tasksService.getTaskById(id);
  }

  @Post()
  createTask(@Body() taskData: CreateTaskDto) {
    return this.tasksService.createTask(taskData);
  }

  @Delete(':id')
  @HttpCode(204)
  deleteTask(@Param() { id }: ParamTaskIdDto) {
    this.tasksService.deleteTask(id);
  }

  @Patch(':id')
  updatePartiallyTask(
    @Param() { id }: ParamTaskIdDto,
    @Body() taskData: PatchTaskDto,
  ) {
    return this.tasksService.updateTask(id, taskData);
  }

  @Put(':id')
  updateTask(@Param() { id }: ParamTaskIdDto, @Body() taskData: UpdateTaskDto) {
    return this.tasksService.updateTask(id, taskData);
  }
}
