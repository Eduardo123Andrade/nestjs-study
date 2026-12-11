import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service.js';

@Controller('app')
export class AppController {
  constructor(private readonly appService: AppService) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('ping')
  getPing(): { ok: boolean } {
    return { ok: true };
  }
}
