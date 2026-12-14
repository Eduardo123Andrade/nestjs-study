import { STATUS_TYPE_LIST } from '../../utils/index.js';

export type TaskStatus = (typeof STATUS_TYPE_LIST)[number];

export interface Task {
  id: string;
  title: string;
  status: TaskStatus;
}
