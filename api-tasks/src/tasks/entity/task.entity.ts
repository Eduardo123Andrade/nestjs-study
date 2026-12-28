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
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

interface CreateTask {
  id: string;
  title: string;
  status: TaskStatus;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
  version: number;
}

export class Task {
  readonly id: string;
  readonly title: string;
  readonly status: TaskStatus;
  readonly userId: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly version: number;

  private constructor(data: CreateTask) {
    this.id = data.id;
    this.title = data.title;
    this.status = data.status;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
    this.userId = data.userId;
    this.version = data.version;
  }

  public static create(title: string, userId: string) {
    const id = generateUuid();
    const status: TaskStatus = 'open';

    return new Task({
      id,
      status,
      title,
      userId,
      createdAt: new Date(),
      updatedAt: new Date(),
      version: 1,
    });
  }

  public static createFromDatabase(data: FromDb) {
    return new Task({
      id: data.id,
      title: data.title,
      status: data.status,
      userId: data.userId,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
      version: data.version,
    });
  }

  public update(data: TaskUpdate) {
    if (this.status === 'done') {
      throw new CanNotEditException(this.status);
    }

    const status = data.status ?? this.status;
    const title = data.title ?? this.title;

    return new Task({
      id: this.id,
      status,
      title,
      userId: this.userId,
      createdAt: this.createdAt,
      updatedAt: new Date(),
      version: this.version,
    });
  }
}
