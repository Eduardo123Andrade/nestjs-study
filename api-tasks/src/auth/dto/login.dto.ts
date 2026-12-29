import { IsNotEmpty, IsString } from 'class-validator';
import { IsEmailDecorator } from '../decorators/is-email.decorator.js';

export class LoginDto {
  @IsEmailDecorator()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;
}
