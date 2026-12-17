import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import { Response } from 'express';
import { EntityNotFoundError, QueryFailedError } from 'typeorm';

/**
 * Every error leaves the API as `{ message, statusCode }`.
 * Postgres unique violations (23505) become 409.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    let statusCode = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Something went wrong';

    if (exception instanceof HttpException) {
      statusCode = exception.getStatus();
      const body = exception.getResponse();
      const raw = typeof body === 'string' ? body : (body as { message?: string | string[] }).message;
      message = Array.isArray(raw) ? raw.join('; ') : raw ?? exception.message;
    } else if (isUniqueViolation(exception)) {
      statusCode = HttpStatus.CONFLICT;
      message = 'Duplicate record';
    } else if (exception instanceof EntityNotFoundError) {
      statusCode = HttpStatus.NOT_FOUND;
      message = 'Not found';
    } else {
      this.logger.error(exception);
    }

    res.status(statusCode).json({ message, statusCode });
  }
}

/** True for a Postgres unique-constraint violation (SQLSTATE 23505). */
export function isUniqueViolation(err: unknown): boolean {
  if (err instanceof QueryFailedError) {
    return (err.driverError as { code?: string } | undefined)?.code === '23505';
  }
  return typeof err === 'object' && err !== null && (err as { code?: string }).code === '23505';
}
