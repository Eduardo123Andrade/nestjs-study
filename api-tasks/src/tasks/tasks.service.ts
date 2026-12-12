import { Injectable, NotFoundException } from '@nestjs/common';
import { Task } from './entity/task.entity.js';

@Injectable()
export class TasksService {
  private tasks: Task[] = [
    { id: '1', title: 'task 1', status: 'open' },
    { id: '2', title: 'task 2', status: 'in_progress' },
    { id: '3', title: 'task 3', status: 'done' },
  ];
  private taskId = 3;

  getTasksByStatus(status?: string) {
    return this.tasks.filter((task) => !status || task.status === status);
  }

  getStats() {
    return { total: this.tasks.length };
  }

  getTaskByID(id: string) {
    const task = this.tasks.find((task) => task.id === id);

    if (!task) {
      throw new NotFoundException(`Task ${id} not found`);
    }

    return task;
  }

  createTask(taskData: { title: string }) {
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
    this.tasks = this.tasks.filter((task) => task.id !== id);
  }
}
