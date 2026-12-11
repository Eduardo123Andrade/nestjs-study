import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { Task } from './entity/task.entity.js';

@Controller('tasks')
export class TasksController {
  private tasks: Task[] = [
    { id: '1', title: 'task 1', status: 'open' },
    { id: '2', title: 'task 2', status: 'in_progress' },
    { id: '3', title: 'task 3', status: 'done' },
  ];
  private taskId = 3;

  @Get()
  getTasksByStatus(@Query('status') status?: string) {
    return this.tasks.filter((task) => !status || task.status === status);
  }

  @Get('stats')
  getStats() {
    return { message: 'ok' };
  }

  @Get(':id')
  getTaskByID(@Param('id') id: string) {
    const task = this.tasks.find((task) => task.id === id);

    if (!task) {
      throw new NotFoundException(`Task ${id} not found`);
    }

    return task;
  }

  @Post()
  createTask(@Body() taskData: { title: string }) {
    this.taskId++;
    const newTask: Task = {
      id: `${this.taskId}`,
      title: taskData.title,
      status: 'open',
    };

    this.tasks.push(newTask);

    return newTask;
  }

  @Delete(':id')
  @HttpCode(204)
  deleteTask(@Param('id') id: string) {
    this.tasks = this.tasks.filter((task) => task.id !== id);
  }
}
