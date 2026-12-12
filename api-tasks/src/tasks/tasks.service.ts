import { Injectable, NotFoundException } from '@nestjs/common';
import { PatchTask, PostTask, Task } from './entity/task.entity.js';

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
      throw new NotFoundException(`Task ${id} not found`);
    }

    return index;
  }

  getTasksByStatus(status?: string) {
    return this.tasks.filter((task) => !status || task.status === status);
  }

  getStats() {
    return { total: this.tasks.length };
  }

  getTaskByID(id: string) {
    const index = this.findIndexByIdOrThrow(id);
    return this.tasks[index];
  }

  createTask(taskData: PostTask) {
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

  updateTask(id: string, taskData: PatchTask) {
    const index = this.findIndexByIdOrThrow(id);
    const task = this.tasks[index];

    const newTaskData = { ...task, ...taskData, id: task.id };

    this.tasks[index] = newTaskData;

    return newTaskData;
  }
}
