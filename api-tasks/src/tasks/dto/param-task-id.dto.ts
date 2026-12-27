import { IsUUID } from 'class-validator';

export class ParamTaskIdDto {
  @IsUUID('7')
  id: string;
}
