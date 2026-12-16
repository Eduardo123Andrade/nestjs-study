import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { API_KEY } from '../utils/index.js';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    const xApiKey = request.headers['x-api-key'];

    if (xApiKey !== API_KEY) {
      throw new UnauthorizedException('Invalid or missing x-api-key');
    }

    return true;
  }
}
