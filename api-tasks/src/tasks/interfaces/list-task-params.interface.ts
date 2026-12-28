import { TaskStatus } from '../entity/task.entity.js';

export interface ListTasksParams {
  userId: string;
  page: number;
  limit: number;
  status?: TaskStatus;
  title?: string;
}
