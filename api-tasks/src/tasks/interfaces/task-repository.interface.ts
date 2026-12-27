import { Task, TaskStatus } from '../entity/task.entity.js';

export const TASK_REPOSITORY_TOKEN = Symbol('TASK_REPOSITORY_TOKEN');

export interface ITaskRepository {
  createTask(taskData: Task): Promise<Task>;
  updateTask(id: string, taskData: Task): Promise<Task>;

  getTaskById(id: string, userId: string): Promise<Task | null>;
  getTasksByStatus(userId: string, status?: TaskStatus): Promise<Task[]>;
  getStats(): Promise<number>;
  getStatsByUser(userId: string): Promise<number>;

  deleteTask(id: string, userId: string): Promise<void>;
}
