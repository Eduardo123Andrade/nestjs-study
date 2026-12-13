import { STATUS_TYPE_LIST } from '../../utils/index.js';

export type TaskStatus = (typeof STATUS_TYPE_LIST)[number];

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
}

export type PostTask = Pick<Task, 'title'>;

export type PatchTask = Partial<Omit<Task, 'id'>>;

export type PutTask = Omit<Task, 'id'>;
