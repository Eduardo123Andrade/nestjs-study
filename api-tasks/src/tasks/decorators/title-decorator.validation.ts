import { applyDecorators } from '@nestjs/common';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export function IsTitle() {
  return applyDecorators(IsString(), IsNotEmpty(), MaxLength(15));
}
