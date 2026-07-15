import { ArgumentsHost, Catch, ExceptionFilter, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { AppError } from '../../../shared/errors/app.error';

@Catch(AppError)
export class AppErrorFilter implements ExceptionFilter {
  public catch(error: AppError, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const status =
      error.code.startsWith('INVALID_WEBHOOK') || error.code === 'WEBHOOK_REPLAY'
        ? HttpStatus.UNAUTHORIZED
        : HttpStatus.BAD_REQUEST;
    response.status(status).json({ statusCode: status, code: error.code, message: error.message });
  }
}
