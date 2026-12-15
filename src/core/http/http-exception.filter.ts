import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  Injectable,
  Logger,
} from '@nestjs/common';
import { HttpAdapterHost } from '@nestjs/core';
import { STATUS_CODES } from 'node:http';
import type { Request } from 'express';
import { RequestContext } from '../database/request.context';

type ExceptionPayload = {
  error?: unknown;
  field?: unknown;
  message?: unknown;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function routeName(request: Request): string {
  return typeof request.route?.path === 'string'
    ? `${request.baseUrl}${request.route.path}`
    : 'unmatched';
}

@Catch()
@Injectable()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  constructor(
    private readonly httpAdapterHost: HttpAdapterHost,
    private readonly requestContext: RequestContext,
  ) { }

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse();
    const requestId = this.requestContext.get('requestId') ?? 'unknown';
    const statusCode = exception instanceof HttpException
      ? exception.getStatus()
      : 500;
    const serverError = statusCode >= 500;
    const payload = exception instanceof HttpException
      ? exception.getResponse()
      : undefined;
    const payloadRecord: ExceptionPayload | undefined = isRecord(payload)
      ? payload
      : undefined;
    const message = serverError
      ? 'Internal server error'
      : typeof payload === 'string'
        ? payload
        : typeof payloadRecord?.message === 'string' || isStringArray(payloadRecord?.message)
          ? payloadRecord.message
          : STATUS_CODES[statusCode] ?? 'Request failed';
    const error = serverError
      ? 'Internal Server Error'
      : typeof payloadRecord?.error === 'string'
        ? payloadRecord.error
        : STATUS_CODES[statusCode] ?? 'Error';
    const field = typeof payloadRecord?.field === 'string'
      ? payloadRecord.field
      : undefined;

    if (serverError) {
      this.logger.error(
        JSON.stringify({
          event: 'http.exception',
          requestId,
          method: request.method,
          route: routeName(request),
          statusCode,
          exception: exception instanceof Error ? exception.name : 'UnknownError',
        }),
        exception instanceof Error ? exception.stack : undefined,
      );
    }

    const body = {
      statusCode,
      error,
      message,
      ...(field ? { field } : {}),
    };

    this.httpAdapterHost.httpAdapter.reply(response, body, statusCode);
  }
}
