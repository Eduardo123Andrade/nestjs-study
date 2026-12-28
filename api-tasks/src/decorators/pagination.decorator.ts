import { applyDecorators } from '@nestjs/common';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Min } from 'class-validator';

export const PaginationDecorator = () =>
  applyDecorators(
    IsOptional(),
    IsInt(),
    Type(() => Number),
    Min(1),
  );
