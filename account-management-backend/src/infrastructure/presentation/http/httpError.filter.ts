import { type ArgumentsHost, Catch, type ExceptionFilter, HttpException } from '@nestjs/common';
import type { Response } from 'express';

/** Keeps HTTP-level errors in the same envelope as business errors. */
@Catch(HttpException)
export class HttpErrorFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const body = exception.getResponse();
    const status = exception.getStatus();
    if (typeof body === 'object' && 'error' in body && typeof body.error === 'object') {
      response.status(status).json(body);
      return;
    }
    if (status === 400 || status === 422) {
      response.status(422).json({
        error: {
          code: 'VALIDATION_ERROR',
          message: 'La solicitud contiene datos inválidos.',
          details: ['Revisa el formato de la solicitud.'],
        },
      });
      return;
    }
    response.status(status).json({
      error: {
        code: status === 404 ? 'HTTP_NOT_FOUND' : 'HTTP_ERROR',
        message:
          status === 404
            ? 'El recurso solicitado no existe.'
            : 'No se pudo completar la solicitud.',
        details: [],
      },
    });
  }
}
