import { IsIn, IsOptional } from 'class-validator';
import { STATUS_TYPE_LIST } from '../../utils/index.js';
import { type TaskStatus } from '../entity/task.entity.js';

export class FilterTaskStatusDto {
  @IsOptional()
  @IsIn(STATUS_TYPE_LIST)
  status?: TaskStatus;
}
