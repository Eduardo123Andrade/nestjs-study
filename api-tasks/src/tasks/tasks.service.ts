import { Inject, Injectable } from '@nestjs/common';
import { TaskNotFoundException } from '../errors/task-not-found.exception.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { PatchTaskDto } from './dto/patch-task.dto.js';
import { Task } from './entity/task.entity.js';
import { ListTasksParams } from './interfaces/list-task-params.interface.js';
import {
  type ITaskRepository,
  TASK_REPOSITORY_TOKEN,
} from './interfaces/task-repository.interface.js';
import { PaginateResult } from '../dto/paginate-result.js';

@Injectable()
export class TasksService {
  constructor(
    @Inject(TASK_REPOSITORY_TOKEN)
    private readonly taskRepository: ITaskRepository,
  ) {}

  async listTasks(params: ListTasksParams) {
    const { items, total } = await this.taskRepository.listTasks(params);
    return new PaginateResult({
      items: items,
      limit: params.limit,
      total: total,
      page: params.page,
    });
  }

  async getStats() {
    const total = await this.taskRepository.getStats();
    return { total };
  }

  async getStatsByUser(userId: string) {
    const total = await this.taskRepository.getStatsByUser(userId);
    return { total };
  }

  async getTaskById(id: string, userId: string) {
    const task = await this.taskRepository.getTaskById(id, userId);

    if (!task) {
      throw new TaskNotFoundException(id);
    }

    return task;
  }

  async createTask(taskData: CreateTaskDto, userId: string) {
    const task = Task.create(taskData.title, userId);
    const createdTask = await this.taskRepository.createTask(task);

    return createdTask;
  }

  async deleteTask(id: string, userId: string) {
    await this.taskRepository.deleteTask(id, userId);
  }

  async updateTask(id: string, userId: string, taskData: PatchTaskDto) {
    const foundTask = await this.taskRepository.getTaskById(id, userId);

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
