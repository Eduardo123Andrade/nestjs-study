import { IsTitle } from '../decorators/title-decorator.validation.js';

export class CreateTaskDto {
  @IsTitle()
  title: string;
}
