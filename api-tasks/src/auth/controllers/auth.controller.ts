import { Body, Controller, Post } from '@nestjs/common';
import { Public } from '../../decorators/public.decorator.js';
import { AuthService } from '../services/auth.service.js';
import { RegisterDto } from '../dto/register.dto.js';

@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('/register')
  async createUser(@Body() authData: RegisterDto) {
    return await this.authService.register(authData);
  }
}
