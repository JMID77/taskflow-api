import { BadRequestException, ClassSerializerInterceptor, INestApplication, Logger, ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Reflector } from "@nestjs/core";
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { ValidationError } from 'class-validator';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { RequestContext } from './core/database/request.context';

function formatValidationErrors(errors: ValidationError[], parent = ''): string[] {
  return errors.flatMap(({ property, constraints, children }) => {
    const path = parent ? `${parent}.${property}` : property;

    return [
      ...Object.values(constraints ?? {}).map((message) => `${path}: ${message}`),
      ...formatValidationErrors(children ?? [], path),
    ];
  });
}

export function setupApp(app: INestApplication): number {
  const requestContext = app.get(RequestContext);
  const requestLogger = new Logger('HttpRequest');

  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestId = randomUUID();
    const startedAt = Date.now();

    res.setHeader('x-request-id', requestId);
    requestContext.run(() => {
      requestContext.set('requestId', requestId);
      res.once('finish', () => {
        const route = typeof req.route?.path === 'string'
          ? `${req.baseUrl}${req.route.path}`
          : 'unmatched';

        requestLogger.log(JSON.stringify({
          event: 'http.request',
          requestId,
          method: req.method,
          route,
          statusCode: res.statusCode,
          durationMs: Date.now() - startedAt,
        }));
      });
      next();
    });
  });

 app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Supprime les propriétés qui ne sont pas dans le DTO
      forbidNonWhitelisted: true, // Rejette la requête si des champs inconnus sont présents
      transform: true, // Transforme automatiquement les types (ex: string en number)
      validationError: {
        target: false,
        value: false,
      },
      exceptionFactory: (errors) =>
        new BadRequestException({
          statusCode: 400,
          error: 'Bad Request',
          message: formatValidationErrors(errors),
        }),
    }),
  );

  app.useGlobalInterceptors(new ClassSerializerInterceptor(app.get(Reflector)));

  
  app.setGlobalPrefix('api/v1');
  
  // Récupérer l'instance globale de ConfigService
  const configService = app.get(ConfigService);

  // Lire le port proprement
  const port = configService.get<number>('PORT', 3000);
  const sessionCookieName = configService.get<string>('NODE_ENV') === 'test'
    ? 'sid'
    : '__Host-sid';
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Taskflow API')
    .setDescription('REST API for users, projects, tasks, and authentication.')
    .setVersion('1.0.0')
    .addCookieAuth(
      sessionCookieName,
      {
        type: 'apiKey',
        in: 'cookie',
        name: sessionCookieName,
        description: 'HttpOnly session cookie set by POST /api/v1/auth/sign-in.',
      },
      'session-cookie',
    )
    .build();
  const swaggerDocument = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('docs', app, swaggerDocument, {
    swaggerOptions: { persistAuthorization: true },
  });

  return port;
}