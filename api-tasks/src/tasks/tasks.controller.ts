import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { FilterTaskStatusDto } from './dto/filter-task-status.dto.js';
import { ParamTaskIdDto } from './dto/param-task-id.dto.js';
import { PatchTaskDto } from './dto/patch-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { TasksService } from './tasks.service.js';
import { DeleteDecorator } from '../decorators/delete.decorator.js';
import { CurrentUser } from '../decorators/current-user.decorator.js';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  getTasksByStatus(
    @Query() { status }: FilterTaskStatusDto,
    @CurrentUser() user: any,
  ) {
    console.log({ user });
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

  @DeleteDecorator()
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
