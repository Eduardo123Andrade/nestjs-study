import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { sendError } from './error-response.js';

@Catch()
export class DefaultExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DefaultExceptionFilter.name);

  // unknown: um catch-all pega qualquer coisa, inclusive `throw 'texto'`.
  catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    const status = HttpStatus.INTERNAL_SERVER_ERROR;

    // O detalhe vai para o log...
    this.logger.error(
      `${request.method} ${request.originalUrl} ${status}`,
      exception instanceof Error ? exception.stack : String(exception),
    );

    // ...e o cliente recebe só uma mensagem genérica.
    sendError(request, response, status, 'Ocorreu um erro interno');
  }
}
