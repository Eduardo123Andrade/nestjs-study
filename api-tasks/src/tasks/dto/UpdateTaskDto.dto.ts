import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { STATUS_TYPE_LIST } from '../../utils/index.js';
import { type TaskStatus } from '../entity/task.entity.js';

export class UpdateTaskDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(15)
  title: string;

  @IsIn(STATUS_TYPE_LIST)
  status: TaskStatus;
}
