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
import { type AuthenticatedUser } from '../types/express.js';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  async getTasksByStatus(
    @Query() { status }: FilterTaskStatusDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return await this.tasksService.getTasksByStatus(user.id, status);
  }

  @Get('stats')
  async getStats(@CurrentUser() user: AuthenticatedUser) {
    return await this.tasksService.getStatsByUser(user.id);
  }

  @Get(':id')
  async getTaskById(
    @Param() { id }: ParamTaskIdDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return await this.tasksService.getTaskById(id, user.id);
  }

  @Post()
  async createTask(
    @Body() taskData: CreateTaskDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return await this.tasksService.createTask(taskData, user.id);
  }

  @DeleteDecorator()
  async deleteTask(
    @Param() { id }: ParamTaskIdDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.tasksService.deleteTask(id, user.id);
  }

  @Patch(':id')
  async updatePartiallyTask(
    @Param() { id }: ParamTaskIdDto,
    @Body() taskData: PatchTaskDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return await this.tasksService.updateTask(id, user.id, taskData);
  }

  @Put(':id')
  async updateTask(
    @Param() { id }: ParamTaskIdDto,
    @Body() taskData: UpdateTaskDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return await this.tasksService.updateTask(id, user.id, taskData);
  }
}
