import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { map, Observable, tap } from 'rxjs';

export interface ApiResponse<T> {
  data: T;
  timestamp: string;
}

@Injectable()
export class TransformResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiResponse<T>
> {
  private readonly logger = new Logger('INTERCEPTOR');
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<ApiResponse<T>> | Promise<Observable<ApiResponse<T>>> {
    const startTime = performance.now();

    return next.handle().pipe(
      map((response) => {
        return {
          data: response,
          timestamp: new Date().toISOString(),
        };
      }),
      tap(() => {
        const now = performance.now();
        const duration = (now - startTime).toFixed(0);
        this.logger.log(`${duration} ms`);
      }),
    );
  }
}
