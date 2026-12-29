import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { Public } from '../../decorators/public.decorator.js';
import { AuthService } from '../services/auth.service.js';
import { RegisterDto } from '../dto/register.dto.js';
import { LoginDto } from '../dto/login.dto.js';

@Public()
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('/register')
  async createUser(@Body() authData: RegisterDto) {
    return await this.authService.register(authData);
  }

  @Post('/login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() loginData: LoginDto) {
    return await this.authService.login(loginData);
  }
}
