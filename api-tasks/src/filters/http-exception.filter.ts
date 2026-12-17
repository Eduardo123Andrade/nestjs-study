import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { sendError } from './error-response.js';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: HttpException, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>(); // getRequest, não getResponse

    const status = exception.getStatus();
    const errors = this.extractErrors(exception.getResponse());

    // 4xx é erro do cliente (warn); 5xx é nosso (error)
    const log = `${request.method} ${request.originalUrl} ${status} - ${exception.message}`;
    if (status >= 500) {
      this.logger.error(log, exception.stack);
    } else {
      this.logger.warn(log);
    }

    sendError(request, response, status, exception.message, errors);
  }

  // getResponse() pode ser string ou objeto, e `message` pode ser string ou array.
  // Só o ValidationPipe manda array: é a lista de erros de validação.
  private extractErrors(body: string | object): string[] {
    if (typeof body === 'object' && 'message' in body) {
      const { message } = body;
      if (Array.isArray(message)) return message.map(String);
    }
    return [];
  }
}
