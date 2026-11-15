/*
This is for satisfying NFR-9:
"NFR-9: If a problem happens (for example, database temporarily unavailable), the system should show a clear error and continue running instead of crashing completely."

This is a global error catcher that looks for ECONNREFUSED, ETIMEDOUT, ENOTFOUND, etc., if found then print in Logger and return something like `{'status': 503, 'message': 'Service is temporarily unavailable, please try again later.'}`, or a more appropriate response, with Status 503. Covers for both when Supabase is unavailable (e.g., project is paused) and Redis is not running (Redis is port 6379).
*/

import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Logger,
} from '@nestjs/common';

const INFRASTRUCTURE_CODES = new Set([
  'ECONNREFUSED',
  'ETIMEDOUT',
  'ENOTFOUND',
  'EHOSTUNREACH',
  'ECONNRESET',
  'EAI_AGAIN',
  'P1001',
  'P1002',
  'P1017',
]);

const UNAVAILABLE_MESSAGE =
  'Service is temporarily unavailable, please try again later.';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const http = host.switchToHttp();
    const response = http.getResponse();
    const request = http.getRequest();

    if (exception instanceof HttpException) {
      return response
        .status(exception.getStatus())
        .json(exception.getResponse());
    }

    if (this.isInfrastructureError(exception)) {
      this.logger.error(
        `Infrastructure unavailable: ${this.getErrorMessage(exception)}`
      );
      return response.status(503).json({
        statusCode: 503,
        message: UNAVAILABLE_MESSAGE,
        timestamp: new Date().toISOString(),
        path: request.url,
      });
    }

    this.logger.error(
      'Unhandled exception',
      exception instanceof Error ? exception.stack : String(exception)
    );
    return response.status(500).json({
      statusCode: 500,
      message: 'Internal server error',
      timestamp: new Date().toISOString(),
      path: request.url,
    });
  }

  private isInfrastructureError(exception: unknown): boolean {
    const visited = new Set<object>();
    let current: unknown = exception;

    while (
      typeof current === 'object' &&
      current !== null &&
      !visited.has(current)
    ) {
      visited.add(current);
      const error = current as {
        cause?: unknown;
        code?: unknown;
        errorCode?: unknown;
        message?: unknown;
        name?: unknown;
      };
      const codes = [error.code, error.errorCode];
      if (
        codes.some(
          (code) => typeof code === 'string' && INFRASTRUCTURE_CODES.has(code)
        )
      ) {
        return true;
      }

      const message = typeof error.message === 'string' ? error.message : '';
      if (
        error.name === 'PrismaClientInitializationError' ||
        /can't reach database server/i.test(message) ||
        [...INFRASTRUCTURE_CODES].some((code) => message.includes(code))
      ) {
        return true;
      }
      current = error.cause;
    }

    return (
      typeof exception === 'string' &&
      [...INFRASTRUCTURE_CODES].some((code) => exception.includes(code))
    );
  }

  private getErrorMessage(exception: unknown): string {
    if (exception instanceof Error) {
      return exception.message;
    }
    if (typeof exception === 'string') {
      return exception;
    }
    if (typeof exception === 'object' && exception !== null) {
      const error = exception as { code?: unknown; message?: unknown };
      if (typeof error.message === 'string') {
        return error.message;
      }
      if (typeof error.code === 'string') {
        return `Infrastructure error code ${error.code}`;
      }
    }
    return 'Unknown infrastructure error';
  }
}
