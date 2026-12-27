import { Injectable } from '@nestjs/common';
import { PrismaClientKnownRequestError } from '@prisma/client/runtime/client';
import { TaskNotFoundException } from '../errors/task-not-found.exception.js';
import { Task as PrismaTask } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { Task, TaskStatus } from './entity/task.entity.js';
import { ITaskRepository } from './interfaces/task-repository.interface.js';
import { CanNotEditException } from '../errors/can-not-edit.error.js';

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
    });
  }

  async createTask(taskData: Task): Promise<Task> {
    const createdTask = await this.prismaService.task.create({
      data: {
        title: taskData.title,
        id: taskData.id,
        status: taskData.status,
        userId: taskData.userId,
        createdAt: taskData.createdAt,
        updatedAt: taskData.updatedAt,
      },
    });

    return this.formatResponseTask(createdTask);
  }

  async updateTask(id: string, data: Task): Promise<Task> {
    const updatedTask = await this.prismaService.task
      .update({
        where: {
          id,
          userId: data.userId,
          status: {
            not: 'done',
          },
        },
        data: {
          title: data.title,
          status: data.status,
          updatedAt: data.updatedAt,
        },
      })
      .catch(async (error) => {
        if (error instanceof PrismaClientKnownRequestError) {
          if (error.code === 'P2025') {
            const task = await this.getTaskById(id, data.userId);

            if (!task) {
              throw new TaskNotFoundException(id);
            }

            throw new CanNotEditException('done');
          }
        }
        throw error;
      });

    return this.formatResponseTask(updatedTask);
  }

  async getTaskById(id: string, userId: string): Promise<Task | null> {
    const foundTask = await this.prismaService.task.findFirst({
      where: { id, userId },
    });

    if (!foundTask) return null;

    return this.formatResponseTask(foundTask);
  }

  async getTasksByStatus(userId: string, status?: TaskStatus): Promise<Task[]> {
    const foundTasks = await this.prismaService.task.findMany({
      where: { userId, status },
    });

    return foundTasks.map(this.formatResponseTask);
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
    await this.prismaService.task
      .delete({
        where: { id, userId },
      })
      .catch((error) => {
        throw this.handleError(error, id);
      });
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
