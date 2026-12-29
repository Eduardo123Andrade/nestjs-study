import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { IsEmailDecorator } from '../decorators/is-email.decorator.js';
import { IsNewPassword } from '../decorators/is-new-password.decorator.js';

export class RegisterDto {
  @IsString()
  @MaxLength(100)
  @IsNotEmpty()
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  name: string;

  @IsEmailDecorator()
  email: string;

  @IsNewPassword()
  password: string;
}
