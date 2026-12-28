import { Max } from 'class-validator';
import { PaginationDecorator } from '../decorators/pagination.decorator.js';

export class Pagination {
  @PaginationDecorator()
  page: number = 1;

  @PaginationDecorator()
  @Max(100)
  limit: number = 10;
}
