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

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  async getTasksByStatus(@Query() { status }: FilterTaskStatusDto) {
    return await this.tasksService.getTasksByStatus(status);
  }

  @Get('stats')
  async getStats() {
    return await this.tasksService.getStats();
  }

  @Get(':id')
  async getTaskById(@Param() { id }: ParamTaskIdDto) {
    return await this.tasksService.getTaskById(id);
  }

  @Post()
  async createTask(@Body() taskData: CreateTaskDto) {
    return await this.tasksService.createTask(taskData);
  }

  @DeleteDecorator()
  async deleteTask(@Param() { id }: ParamTaskIdDto) {
    await this.tasksService.deleteTask(id);
  }

  @Patch(':id')
  async updatePartiallyTask(
    @Param() { id }: ParamTaskIdDto,
    @Body() taskData: PatchTaskDto,
  ) {
    return await this.tasksService.updateTask(id, taskData);
  }

  @Put(':id')
  async updateTask(
    @Param() { id }: ParamTaskIdDto,
    @Body() taskData: UpdateTaskDto,
  ) {
    return await this.tasksService.updateTask(id, taskData);
  }
}
