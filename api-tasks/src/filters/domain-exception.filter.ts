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
import { InvalidCredentialsException } from '../errors/invalid-credentials.error.js';
import { UserNoLongerExistsException } from '../errors/user-no-longer-exists.error.js';

type DomainException =
  | CanNotEditException
  | TaskConflictException
  | EmailAlreadyInUseException
  | InvalidCredentialsException
  | UserNoLongerExistsException;

@Catch(
  CanNotEditException,
  TaskConflictException,
  EmailAlreadyInUseException,
  InvalidCredentialsException,
  UserNoLongerExistsException,
)
export class DomainFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainFilter.name);

  catch(exception: DomainException, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const response = context.getResponse<Response>();
    const request = context.getRequest<Request>();

    // A tradução domínio → HTTP mora aqui, não na exceção.
    const status = this.getStatus(exception);

    this.logger.warn(
      `${request.method} ${request.originalUrl} ${status} - ${exception.message}`,
    );

    // A mensagem de domínio foi escrita para o usuário, então pode ir no body.
    sendError(request, response, status, exception.message);
  }

  private getStatus(exception: DomainException): HttpStatus {
    if (exception instanceof InvalidCredentialsException) {
      return HttpStatus.UNAUTHORIZED;
    }

    if (exception instanceof UserNoLongerExistsException) {
      return HttpStatus.UNAUTHORIZED;
    }

    return HttpStatus.CONFLICT;
  }
}
