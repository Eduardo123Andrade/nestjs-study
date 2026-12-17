import { Injectable } from '@nestjs/common';
import { TaskNotFoundException } from '../errors/task-not-found.exception.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { PatchTaskDto } from './dto/patch-task.dto.js';
import { Task, TaskStatus } from './entity/task.entity.js';
import { CanNotEditException } from '../errors/can-not-edit.error.js';

@Injectable()
export class TasksService {
  private tasks: Task[] = [
    { id: '1', title: 'task 1', status: 'open' },
    { id: '2', title: 'task 2', status: 'in_progress' },
    { id: '3', title: 'task 3', status: 'done' },
  ];
  private taskId = 3;

  private findIndexById(id: string) {
    return this.tasks.findIndex((item) => item.id === id);
  }

  private findIndexByIdOrThrow(id: string) {
    const index = this.findIndexById(id);

    if (index === -1) {
      throw new TaskNotFoundException(id);
    }

    return index;
  }

  getTasksByStatus(status?: TaskStatus) {
    return this.tasks.filter((task) => !status || task.status === status);
  }

  getStats() {
    return { total: this.tasks.length };
  }

  getTaskById(id: string) {
    const index = this.findIndexByIdOrThrow(id);
    return this.tasks[index];
  }

  createTask(taskData: CreateTaskDto) {
    this.taskId++;
    const newTask: Task = {
      id: `${this.taskId}`,
      title: taskData.title,
      status: 'open',
    };

    this.tasks.push(newTask);

    return newTask;
  }

  deleteTask(id: string) {
    const tasks = this.tasks.filter((task) => task.id !== id);

    if (tasks.length === this.tasks.length) {
      throw new TaskNotFoundException(id);
    }

    this.tasks = tasks;
  }

  updateTask(id: string, taskData: PatchTaskDto) {
    const index = this.findIndexByIdOrThrow(id);
    const task = this.tasks[index];

    if (task.status === 'done') {
      throw new CanNotEditException(task.status);
    }

    const newTaskData: Task = {
      id: task.id,
      status: taskData.status ?? task.status,
      title: taskData.title ?? task.title,
    };

    this.tasks[index] = newTaskData;

    return newTaskData;
  }
}
