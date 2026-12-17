import type { Request, Response } from 'express';

// Envelope de erro: separado do { data, timestamp } do sucesso.
// O cliente sabe que deu erro pela presença de `error`, sem olhar o statusCode.
export interface ErrorResponse {
  error: {
    statusCode: number;
    message: string;
    errors: string[];
    path: string;
  };
  timestamp: string;
}

// Os três filtros montam a resposta do mesmo jeito: centralizado aqui.
export function sendError(
  request: Request,
  response: Response,
  statusCode: number,
  message: string,
  errors: string[] = [],
) {
  const body: ErrorResponse = {
    error: { statusCode, message, errors, path: request.originalUrl },
    timestamp: new Date().toISOString(),
  };

  response.status(statusCode).json(body);
}
