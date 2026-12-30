import { Inject, Injectable } from '@nestjs/common';
import { PaginateResult } from '../dto/paginate-result.js';
import { TaskNotFoundException } from '../errors/task-not-found.exception.js';
import { UserRole } from '../generated/prisma/enums.js';
import { CreateTaskDto } from './dto/create-task.dto.js';
import { PatchTaskDto } from './dto/patch-task.dto.js';
import { Task } from './entity/task.entity.js';
import { ListTasksParams } from './interfaces/list-task-params.interface.js';
import {
  type ITaskRepository,
  TASK_REPOSITORY_TOKEN,
} from './interfaces/task-repository.interface.js';

interface TaskAccessParams {
  id: string;
  userId: string;
  role: UserRole;
}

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

  async getTaskById(param: TaskAccessParams) {
    const task = await this.getTask(param);

    if (!task) {
      throw new TaskNotFoundException(param.id);
    }

    return task;
  }

  private async getTask(param: TaskAccessParams): Promise<Task | null> {
    if (param.role && param.role === 'admin') {
      return await this.taskRepository.getAnyTaskById(param.id);
    }

    return await this.taskRepository.getTaskById(param.id, param.userId);
  }

  async createTask(taskData: CreateTaskDto, userId: string) {
    const task = Task.create(taskData.title, userId);
    const createdTask = await this.taskRepository.createTask(task);

    return createdTask;
  }

  async deleteTask(param: TaskAccessParams) {
    if (param.role && param.role === 'admin')
      return await this.taskRepository.deleteAnyTask(param.id);

    return await this.taskRepository.deleteTask(param.id, param.userId);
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

    const updatedTaskFromDb = await this.taskRepository.updateTask(updatedTask);

    return updatedTaskFromDb;
  }
}
