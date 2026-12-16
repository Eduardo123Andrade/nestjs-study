import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { catchError, map, Observable, tap } from 'rxjs';

interface Response<T> {
  data: T;
  timestamp: string;
}

@Injectable()
export class TransformResponseInterceptor<T> implements NestInterceptor<
  T,
  Response<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<Response<T>> | Promise<Observable<Response<T>>> {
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
        Logger.log(`${duration} ms`);
      }),
    );
  }
}
