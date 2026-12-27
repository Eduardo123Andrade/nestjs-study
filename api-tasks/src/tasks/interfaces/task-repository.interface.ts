import { Task, TaskStatus } from '../entity/task.entity.js';

export const TASK_REPOSITORY_TOKEN = Symbol('TASK_REPOSITORY_TOKEN');

export interface ITaskRepository {
  createTask(taskData: Task): Promise<Task>;
  updateTask(id: string, taskData: Task): Promise<Task>;

  getTaskById(id: string): Promise<Task | null>;
  getTasksByStatus(status?: TaskStatus): Promise<Task[]>;
  getStats(): Promise<number>;

  deleteTask(id: string): Promise<void>;
}
