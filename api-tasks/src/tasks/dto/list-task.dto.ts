import { IsIn, IsOptional } from 'class-validator';
import { Pagination } from '../../dto/pagination.dto.js';
import { STATUS_TYPE_LIST } from '../../utils/index.js';
import { IsTitle } from '../decorators/title-decorator.validation.js';
import { type TaskStatus } from '../entity/task.entity.js';

export class ListTaskDto extends Pagination {
  @IsOptional()
  @IsIn(STATUS_TYPE_LIST)
  status?: TaskStatus;

  @IsTitle()
  @IsOptional()
  title?: string;
}
