import { PartialType } from '@nestjs/mapped-types';
import { UpdateTaskDto } from './UpdateTaskDto.dto.js';

export class PatchTaskDto extends PartialType(UpdateTaskDto) {}
