import { Task } from '../entity/task.entity.js';
import { ListTasksParams } from './list-task-params.interface.js';

export const TASK_REPOSITORY_TOKEN = Symbol('TASK_REPOSITORY_TOKEN');

export interface ITaskRepository {
  createTask(taskData: Task): Promise<Task>;
  updateTask(id: string, taskData: Task): Promise<Task>;

  getTaskById(id: string, userId: string): Promise<Task | null>;

  listTasks(params: ListTasksParams): Promise<{ items: Task[]; total: number }>;

  getStats(): Promise<number>;
  getStatsByUser(userId: string): Promise<number>;

  deleteTask(id: string, userId: string): Promise<void>;
}
