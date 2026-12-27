import { CanNotEditException } from '../../errors/can-not-edit.error.js';
import { STATUS_TYPE_LIST } from '../../utils/index.js';
import { generateUuid } from '../../utils/functions/generate-uuid.js';

export type TaskStatus = (typeof STATUS_TYPE_LIST)[number];

interface TaskUpdate {
  title?: string;
  status?: TaskStatus;
}

interface FromDb {
  id: string;
  title: string;
  status: TaskStatus;
  createdAt: Date;
  updatedAt: Date;
}

export class Task {
  readonly id: string;
  readonly title: string;
  readonly status: TaskStatus;
  readonly createdAt: Date;
  readonly updatedAt: Date;

  private constructor(
    id: string,
    title: string,
    status: TaskStatus,
    createdAt: Date,
    updatedAt: Date,
  ) {
    this.id = id;
    this.title = title;
    this.status = status;
    this.createdAt = createdAt;
    this.updatedAt = updatedAt;
  }

  public static create(title: string) {
    const id = generateUuid();
    const status: TaskStatus = 'open';

    return new Task(id, title, status, new Date(), new Date());
  }

  public static createFromDatabase(data: FromDb) {
    return new Task(
      data.id,
      data.title,
      data.status,
      data.createdAt,
      data.updatedAt,
    );
  }

  public update(data: TaskUpdate) {
    if (this.status === 'done') {
      throw new CanNotEditException(this.status);
    }

    const status = data.status ?? this.status;
    const title = data.title ?? this.title;

    return new Task(this.id, title, status, this.createdAt, new Date());
  }
}
