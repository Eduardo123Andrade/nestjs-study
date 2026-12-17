import { UnauthorizedException } from '@nestjs/common';
import { Request } from 'express';

export const getApiKey = (req: Request): string => {
  const apiKey = req.headers['x-api-key'];

  if (typeof apiKey !== 'string') {
    throw new UnauthorizedException('Invalid format or missing x-api-key');
  }

  return apiKey;
};
