export type TaskStatus = 'open' | 'in_progress' | 'done';

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
}

export type PostTask = Pick<Task, 'title'>;

export type PatchTask = Partial<Omit<Task, 'id'>>;

export type PutTask = Omit<Task, 'id'>;
