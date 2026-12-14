import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';

@Injectable()
export class LoggerMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: Request, res: Response, next: NextFunction) {
    const startTime = performance.now();

    res.on('finish', () => {
      const duration = (performance.now() - startTime).toFixed(0);
      this.logger.log(
        `method: ${req.method} path: ${req.url} originalUrl: ${req.originalUrl} statusCode: ${res.statusCode} time: ${duration} ms`,
      );
    });

    next();
  }
}
