import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ZodError } from 'zod';

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const res = ctx.getResponse<Response>();
    const req = ctx.getRequest<Request>();

    if (exception instanceof ZodError) {
      return res.status(400).json({
        statusCode: 400,
        code: 'VALIDATION_ERROR',
        message: 'Invalid request body or query',
        details: exception.flatten(),
        path: req.url,
      });
    }

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const message = typeof body === 'string' ? body : (body as { message?: string }).message ?? 'Error';
      const code = (body as { code?: string }).code;
      return res.status(status).json({ statusCode: status, code, message, path: req.url });
    }

    this.logger.error('Unhandled exception', (exception as Error)?.stack);
    return res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: 500,
      code: 'INTERNAL_ERROR',
      message: 'Internal server error',
      path: req.url,
    });
  }
}
