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
import { CurrentUser } from '../decorators/current-user.decorator.js';
import { DeleteDecorator } from '../decorators/delete.decorator.js';
import { Roles } from '../decorators/roles.decorator.js';
import { type AuthenticatedUser } from '../types/express.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { ListTaskDto } from './dto/list-task.dto.js';
import { ParamTaskIdDto } from './dto/param-task-id.dto.js';
import { PatchTaskDto } from './dto/patch-task.dto.js';
import { UpdateTaskDto } from './dto/update-task.dto.js';
import { TasksService } from './tasks.service.js';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  async listTasks(
    @CurrentUser() user: AuthenticatedUser,
    @Query() params: ListTaskDto,
  ) {
    return await this.tasksService.listTasks({ ...params, userId: user.id });
  }

  @Get('stats')
  async getStats(@CurrentUser() user: AuthenticatedUser) {
    return await this.tasksService.getStatsByUser(user.id);
  }

  @Get(':id')
  @Roles(['user', 'admin'])
  async getTaskById(
    @Param() { id }: ParamTaskIdDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return await this.tasksService.getTaskById({
      id,
      userId: user.id,
      role: user.role,
    });
  }

  @Post()
  async createTask(
    @Body() taskData: CreateTaskDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return await this.tasksService.createTask(taskData, user.id);
  }

  @DeleteDecorator()
  @Roles(['user', 'admin'])
  async deleteTask(
    @Param() { id }: ParamTaskIdDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.tasksService.deleteTask({
      id,
      userId: user.id,
      role: user.role,
    });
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
