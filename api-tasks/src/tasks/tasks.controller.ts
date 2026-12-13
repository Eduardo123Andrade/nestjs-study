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
import { TasksService } from './tasks.service.js';
import { UpdateTaskDto } from './dto/UpdateTaskDto.dto.js';
import { CreateTaskDto } from './dto/CreateTaskDto.dto.js';
import { FilterTaskIdDto } from './dto/FilterTaskIdDto.dto.js';
import { FilterTaskStatusDto } from './dto/FilterTaskStatusDto.dto.js';
import { PatchTaskDto } from './dto/PatchTaskDto.dto.js';

@Controller('tasks')
export class TasksController {
  constructor(private readonly tasksService: TasksService) {}

  @Get()
  getTasksByStatus(@Query() data?: FilterTaskStatusDto) {
    return this.tasksService.getTasksByStatus(data?.status);
  }

  @Get('stats')
  getStats() {
    return this.tasksService.getStats();
  }

  @Get(':id')
  getTaskByID(@Param() { id }: FilterTaskIdDto) {
    return this.tasksService.getTaskByID(id);
  }

  @Post()
  createTask(@Body() taskData: CreateTaskDto) {
    return this.tasksService.createTask(taskData);
  }

  @Delete(':id')
  @HttpCode(204)
  deleteTask(@Param() { id }: FilterTaskIdDto) {
    this.tasksService.deleteTask(id);
  }

  @Patch(':id')
  updatePartiallyTask(
    @Param() { id }: FilterTaskIdDto,
    @Body() taskData: PatchTaskDto,
  ) {
    return this.tasksService.updateTask(id, taskData);
  }

  @Put(':id')
  updateTask(
    @Param() { id }: FilterTaskIdDto,
    @Body() taskData: UpdateTaskDto,
  ) {
    return this.tasksService.updateTask(id, taskData);
  }
}
