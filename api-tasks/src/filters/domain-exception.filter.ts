import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { CanNotEditException } from '../errors/can-not-edit.error.js';
import { sendError } from './error-response.js';
import { TaskConflictException } from '../errors/task-conflict.error.js';
import { EmailAlreadyInUseException } from '../errors/email-already-in-use.error.js';

@Catch(CanNotEditException, TaskConflictException, EmailAlreadyInUseException)
export class DomainFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainFilter.name);

  catch(
    exception:
      CanNotEditException | TaskConflictException | EmailAlreadyInUseException,
    host: ArgumentsHost,
  ) {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    // A tradução domínio → HTTP mora aqui, não na exceção.
    const status = HttpStatus.CONFLICT;

    this.logger.warn(
      `${request.method} ${request.originalUrl} ${status} - ${exception.message}`,
    );

    // A mensagem de domínio foi escrita para o usuário, então pode ir no body.
    sendError(request, response, status, exception.message);
  }
}
