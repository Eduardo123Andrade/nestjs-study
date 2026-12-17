import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { API_KEY_PREFIX, getApiKey, getUserByApiKey } from '../utils/index.js';
import { Reflector } from '@nestjs/core';
import { Public } from '../decorators/public.decorator.js';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext) {
    const isPublic = this.reflector.getAllAndOverride(Public, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const xApiKey = getApiKey(request);

    if (!this.validateApiKey(xApiKey)) {
      throw new UnauthorizedException('Invalid x-api-key');
    }

    const user = getUserByApiKey(xApiKey);

    if (!user) {
      throw new UnauthorizedException('Invalid x-api-key');
    }

    request.user = user;

    return true;
  }

  private validateApiKey(apiKey: string) {
    return apiKey.startsWith(API_KEY_PREFIX);
  }
}
