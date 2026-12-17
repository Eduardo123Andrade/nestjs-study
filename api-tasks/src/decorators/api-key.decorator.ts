import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';
import { getApiKey } from '../utils/index.js';

type ApiKeyParamType = 'masked' | 'clean';

const formatApiKey = (format: ApiKeyParamType, apiKey: string) => {
  if (format === 'masked') {
    return '****************';
  }

  return apiKey;
};

export const ApiKey = createParamDecorator(
  (format: ApiKeyParamType = 'clean', ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest<Request>();
    const xApiKey = getApiKey(request);
    return formatApiKey(format, xApiKey);
  },
);
