import { IsIn } from 'class-validator';
import { STATUS_TYPE_LIST } from '../../utils/index.js';
import { IsTitle } from '../decorators/title-decorator.validation.js';
import { type TaskStatus } from '../entity/task.entity.js';

export class UpdateTaskDto {
  @IsTitle()
  title: string;

  @IsIn(STATUS_TYPE_LIST)
  status: TaskStatus;
}
