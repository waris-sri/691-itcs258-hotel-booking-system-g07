import {
  ArgumentsHost,
  BadRequestException,
  CallHandler,
  Catch,
  ExceptionFilter,
  ExecutionContext,
  Global,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
  Module,
  NestInterceptor,
  NotFoundException,
  SetMetadata,
  ValidationError,
  ValidationPipe,
} from '@nestjs/common';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE, Reflector } from '@nestjs/core';
import { Request, Response } from 'express';
import { Observable, map } from 'rxjs';

/** Usage: @ResponseMessage('Booking created successfully.') */
const RESPONSE_MESSAGE_KEY = 'response_message';
export const ResponseMessage = (message: string) =>
  SetMetadata(RESPONSE_MESSAGE_KEY, message);

function flatten(
  errors: ValidationError[],
  parent = ''
): { field: string; messages: string[] }[] {
  return errors.flatMap((e) => {
    const field = parent ? `${parent}.${e.property}` : e.property;
    const own =
      e.constraints ? [{ field, messages: Object.values(e.constraints) }] : [];
    return [...own, ...flatten(e.children ?? [], field)];
  });
}

/** Clear messages for invalid/incomplete data: "Invalid or incomplete data. room_id: room_id should not be empty" */
const createValidationPipe = () =>
  new ValidationPipe({
    whitelist: true,
    transform: true,
    exceptionFactory: (errors) => {
      const details = flatten(errors);
      const summary = details
        .map((d) => `${d.field}: ${d.messages[0]}`)
        .join('; ');
      return new BadRequestException({
        message: `Invalid or incomplete data. ${summary}`,
        errors: details,
      });
    },
  });

/** Maps common Prisma errors to friendly HTTP errors. */
function fromPrisma(
  code: string
): { status: number; message: string } | undefined {
  switch (code) {
    case 'P2025':
      return { status: 404, message: 'The requested record was not found.' };
    case 'P2002':
      return {
        status: 409,
        message: 'A record with these details already exists.',
      };
    case 'P2003':
      return {
        status: 409,
        message:
          'This record is linked to other data (or the referenced record does not exist).',
      };
  }
}

/** Uniform error body: { success:false, statusCode, message, errors?, path, timestamp } */
@Catch()
class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    let status: number = HttpStatus.INTERNAL_SERVER_ERROR;
    let message = 'Something went wrong on our side. Please try again later.';
    let errors: unknown;

    const prismaCode = (exception as { code?: unknown })?.code;
    const mapped =
      typeof prismaCode === 'string' ? fromPrisma(prismaCode) : undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const body = exception.getResponse();
      if (typeof body === 'string') message = body;
      else {
        const b = body as { message?: string | string[]; errors?: unknown };
        message =
          Array.isArray(b.message) ?
            b.message.join('; ')
          : (b.message ?? exception.message);
        errors = b.errors;
      }
    } else if (mapped) {
      ({ status, message } = mapped);
    } else {
      this.logger.error(
        exception instanceof Error ? exception.stack : String(exception)
      );
    }

    ctx
      .getResponse<Response>()
      .status(status)
      .json({
        success: false,
        statusCode: status,
        message,
        ...(errors ? { errors } : {}),
        path: ctx.getRequest<Request>().url,
        timestamp: new Date().toISOString(),
      });
  }
}

/** Builds e.g. "Booking created successfully." from the request, so existing controllers need no changes. */
function resourceOf(req: Request) {
  const first = req.path.split('/').filter(Boolean)[0] ?? 'Item';
  const name = first === 'auth' ? 'user' : first.replace(/s$/, '');
  return name.charAt(0).toUpperCase() + name.slice(1);
}

function defaultMessage(req: Request): string {
  if (req.path.endsWith('/login')) return 'Login successful.';
  if (req.path.endsWith('/register')) return 'Registered successfully.';
  const resource = resourceOf(req);
  switch (req.method) {
    case 'POST':
      return `${resource} created successfully.`;
    case 'PUT':
    case 'PATCH':
      return `${resource} updated successfully.`;
    case 'DELETE':
      return `${resource} ${resource === 'Booking' ? 'cancelled' : 'deleted'} successfully.`;
    default:
      return `${resource} data retrieved successfully.`;
  }
}

/**
 * Wraps successful responses as { success: true, message, data }.
 * - Message: @ResponseMessage(...) if set, otherwise generated from the route.
 * - A GET that returns nothing (null) becomes a clear 404, e.g. "Booking not found."
 */
@Injectable()
class ResponseInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const req = context.switchToHttp().getRequest<Request>();
    const custom = this.reflector.getAllAndOverride<string>(
      RESPONSE_MESSAGE_KEY,
      [context.getHandler(), context.getClass()]
    );

    return next.handle().pipe(
      map((data) => {
        if (req.method === 'GET' && (data === null || data === undefined)) {
          throw new NotFoundException(`${resourceOf(req)} not found.`);
        }
        return { success: true, message: custom ?? defaultMessage(req), data };
      })
    );
  }
}

/** Import once in AppModule. */
@Global()
@Module({
  providers: [
    { provide: APP_PIPE, useFactory: createValidationPipe },
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: ResponseInterceptor },
  ],
})
export class SystemBehaviorModule {}
