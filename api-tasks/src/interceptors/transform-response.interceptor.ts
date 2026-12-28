import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { map, Observable, tap } from 'rxjs';
import { PaginateResult } from '../dto/paginate-result.js';

interface SimpleApiResponse<T> {
  data: T;
  timestamp: string;
}

interface PaginateApiResponse<T> extends SimpleApiResponse<T[]> {
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

type ApiResponse<T> = SimpleApiResponse<T> | PaginateApiResponse<T>;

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
        if (response instanceof PaginateResult) {
          return {
            data: response.items,
            timestamp: new Date().toISOString(),
            meta: {
              limit: response.limit,
              page: response.page,
              total: response.total,
              totalPages: response.totalPages,
            },
          };
        }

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
