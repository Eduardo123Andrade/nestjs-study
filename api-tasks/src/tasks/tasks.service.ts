import { Inject, Injectable } from '@nestjs/common';
import { TaskNotFoundException } from '../errors/task-not-found.exception.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { PatchTaskDto } from './dto/patch-task.dto.js';
import { Task, TaskStatus } from './entity/task.entity.js';
import {
  type ITaskRepository,
  TASK_REPOSITORY_TOKEN,
} from './interfaces/task-repository.interface.js';

@Injectable()
export class TasksService {
  constructor(
    @Inject(TASK_REPOSITORY_TOKEN)
    private readonly taskRepository: ITaskRepository,
  ) {}

  async getTasksByStatus(status?: TaskStatus) {
    return await this.taskRepository.getTasksByStatus(status);
  }

  async getStats() {
    const total = await this.taskRepository.getStats();
    return { total };
  }

  async getTaskById(id: string) {
    const task = await this.taskRepository.getTaskById(id);

    if (!task) {
      throw new TaskNotFoundException(id);
    }

    return task;
  }

  async createTask(taskData: CreateTaskDto) {
    const task = Task.create(taskData.title);
    const createdTask = await this.taskRepository.createTask(task);

    return createdTask;
  }

  async deleteTask(id: string) {
    await this.taskRepository.deleteTask(id);
  }

  async updateTask(id: string, taskData: PatchTaskDto) {
    const foundTask = await this.taskRepository.getTaskById(id);

    if (!foundTask) {
      throw new TaskNotFoundException(id);
    }

    const updatedTask = foundTask.update({
      title: taskData.title,
      status: taskData.status,
    });

    const updatedTaskFromDb = await this.taskRepository.updateTask(
      updatedTask.id,
      updatedTask,
    );

    return updatedTaskFromDb;
  }
}
