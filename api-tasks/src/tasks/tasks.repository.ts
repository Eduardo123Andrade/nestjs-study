import { Injectable } from '@nestjs/common';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';
import { TaskConflictException } from '../errors/task-conflict.error.js';
import { TaskNotFoundException } from '../errors/task-not-found.exception.js';
import { UserNoLongerExistsException } from '../errors/user-no-longer-exists.error.js';
import { Prisma, Task as PrismaTask } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Task } from './entity/task.entity.js';
import { ListTasksParams } from './interfaces/list-task-params.interface.js';
import { ITaskRepository } from './interfaces/task-repository.interface.js';

@Injectable()
export class TasksRepository implements ITaskRepository {
  constructor(private readonly prismaService: PrismaService) {}

  private formatResponseTask(data: PrismaTask): Task {
    return Task.createFromDatabase({
      id: data.id,
      title: data.title,
      status: data.status,
      userId: data.userId,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
      version: data.version,
    });
  }

  async createTask(taskData: Task): Promise<Task> {
    const createdTask = await this.prismaService.task
      .create({
        data: {
          title: taskData.title,
          id: taskData.id,
          status: taskData.status,
          userId: taskData.userId,
          createdAt: taskData.createdAt,
          updatedAt: taskData.updatedAt,
          version: taskData.version,
        },
      })
      .catch((err) => {
        if (
          err instanceof PrismaClientKnownRequestError &&
          err.code === 'P2003'
        ) {
          throw new UserNoLongerExistsException();
        }
        throw err;
      });

    return this.formatResponseTask(createdTask);
  }

  async updateTask(data: Task): Promise<Task> {
    const updatedTask = await this.prismaService.task
      .update({
        where: {
          id: data.id,
          userId: data.userId,
          version: data.version,
        },
        data: {
          title: data.title,
          status: data.status,
          updatedAt: data.updatedAt,
          version: {
            increment: 1,
          },
        },
      })
      .catch((error) => {
        if (error instanceof PrismaClientKnownRequestError) {
          if (error.code === 'P2025') {
            throw new TaskConflictException(data.id);
          }
        }

        throw error;
      });

    return this.formatResponseTask(updatedTask);
  }

  async getTaskById(id: string, userId: string): Promise<Task | null> {
    return await this.findTask({ id, userId });
  }

  async getAnyTaskById(id: string): Promise<Task | null> {
    return await this.findTask({ id });
  }
  private async findTask(where: Prisma.TaskWhereUniqueInput) {
    const foundTask = await this.prismaService.task.findFirst({
      where,
    });

    if (!foundTask) return null;

    return this.formatResponseTask(foundTask);
  }

  async listTasks(
    params: ListTasksParams,
  ): Promise<{ items: Task[]; total: number }> {
    const where: Prisma.TaskWhereInput = {
      userId: params.userId,
      status: params.status,
      title: params.title
        ? {
            contains: params.title,
            mode: 'insensitive',
          }
        : undefined,
    };

    const [list, count] = await this.prismaService.$transaction([
      this.prismaService.task.findMany({
        where,
        skip: (params.page - 1) * params.limit,
        take: params.limit,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
      this.prismaService.task.count({ where }),
    ]);

    return {
      items: list.map(this.formatResponseTask),
      total: count,
    };
  }

  async getStats(): Promise<number> {
    const quantity = await this.prismaService.task.count();

    return quantity;
  }

  async getStatsByUser(userId: string): Promise<number> {
    const quantity = await this.prismaService.task.count({
      where: { userId },
    });

    return quantity;
  }

  async deleteTask(id: string, userId: string): Promise<void> {
    return await this.removeTask({ id, userId }).catch((error) => {
      throw this.handleError(error, id);
    });
  }

  async deleteAnyTask(id: string): Promise<void> {
    return await this.removeTask({ id }).catch((error) => {
      throw this.handleError(error, id);
    });
  }

  private async removeTask(where: Prisma.TaskWhereUniqueInput): Promise<void> {
    await this.prismaService.task.delete({ where });
  }

  private handleError(error: Error, id: string): Error {
    if (error instanceof PrismaClientKnownRequestError) {
      if (error.code === 'P2025') {
        return new TaskNotFoundException(id);
      }
    }
    return error;
  }
}
