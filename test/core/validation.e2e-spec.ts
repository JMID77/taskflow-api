import { Controller, INestApplication, Logger, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Public } from '@nestjs/authentication';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { setupApp } from '../../src/app.setup';

@Public()
@Controller('_test-errors')
class TestOnlyErrorController {
  @Post('unexpected')
  throwUnexpectedError(): never {
    throw new Error('Private internal failure');
  }
}

describe('Validation des entrées', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
      controllers: [TestOnlyErrorController],
    }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('ne renvoie ni ne journalise les valeurs rejetées', async () => {
    const sensitiveValue = 'sensitive-password-marker-123';
    const logSpy = jest.spyOn(console, 'log').mockImplementation(() => {});

    try {
      const response = await request(app.getHttpServer())
        .post('/api/v1/auth/sign-up')
        .send({ email: 'not-an-email', password: sensitiveValue })
        .expect(400);

      const responseBody = JSON.stringify(response.body);
      expect(response.body).toMatchObject({ statusCode: 400, error: 'Bad Request' });
      expect(response.body.message).toEqual(
        expect.arrayContaining([expect.stringContaining('email')]),
      );
      expect(response.headers['x-request-id']).toMatch(/^[\da-f-]{36}$/i);
      expect(responseBody).not.toContain(sensitiveValue);
      expect(responseBody).not.toContain('not-an-email');
      const loggedContent = logSpy.mock.calls.flat().map(String).join('\n');
      expect(loggedContent).not.toContain(sensitiveValue);
      expect(loggedContent).not.toContain('not-an-email');
    } finally {
      logSpy.mockRestore();
    }
  });

  it('renvoie le même format pour une route inconnue', async () => {
    const response = await request(app.getHttpServer())
      .get('/api/v1/route-inconnue')
      .expect(404);

    expect(response.body).toMatchObject({
      statusCode: 404,
      error: 'Not Found',
    });
    expect(response.headers['x-request-id']).toBeDefined();
  });

  it('publie les routes, les schémas DTO et l’authentification cookie dans OpenAPI', async () => {
    const response = await request(app.getHttpServer())
      .get('/docs-json')
      .expect(200);
    const document = response.body;

    expect(document.info.title).toBe('Taskflow API');
    expect(document.paths['/api/v1/auth/sign-in'].post).toBeDefined();
    expect(document.paths['/api/v1/auth/sign-out'].post).toBeDefined();
    expect(document.paths['/api/v1/auth/forgot-password'].post).toBeDefined();
    expect(document.paths['/api/v1/auth/reset-password'].post).toBeDefined();
    expect(document.components.schemas.SignUpDto.properties.displayName).toBeDefined();
    expect(document.paths['/api/v1/tasks'].post.requestBody.content['application/json'].schema.$ref)
      .toBe('#/components/schemas/CreateTaskDto');
    expect(document.paths['/api/v1/tasks/{id}'].delete.responses['400']).toBeDefined();
    expect(document.paths['/api/v1/tasks/{id}'].delete.responses['500'].content['application/json'].schema.$ref)
      .toBe('#/components/schemas/ApiErrorResponseDto');
    expect(document.components.schemas.CreateTaskDto.properties.project_id).toBeDefined();
    expect(document.components.schemas.CreateTaskDto.properties.owner_id).toBeDefined();
    expect(document.components.schemas.CreateUserDto.properties.password_hash.writeOnly).toBe(true);
    expect(document.components.securitySchemes['session-cookie']).toMatchObject({
      type: 'apiKey',
      in: 'cookie',
      name: expect.stringMatching(/^(sid|__Host-sid)$/),
    });
    expect(document.paths['/api/v1/me'].get.security).toContainEqual({
      'session-cookie': [],
    });
  });

  it('masque une erreur inattendue et la corrèle dans les logs', async () => {
    const requestSecret = 'request-body-secret-marker';
    const requestLogSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => {});
    const errorLogSpy = jest.spyOn(Logger.prototype, 'error').mockImplementation(() => {});

    try {
      const response = await request(app.getHttpServer())
        .post('/api/v1/_test-errors/unexpected')
        .send({ secret: requestSecret })
        .expect(500);

      expect(response.body).toEqual({
        statusCode: 500,
        error: 'Internal Server Error',
        message: 'Internal server error',
      });

      const requestId = response.headers['x-request-id'];
      expect(requestId).toMatch(/^[\da-f-]{36}$/i);

      const logContent = [...requestLogSpy.mock.calls, ...errorLogSpy.mock.calls]
        .flat()
        .map(String)
        .join('\n');
      expect(logContent).toContain(requestId);
      expect(logContent).not.toContain(requestSecret);
      expect(JSON.stringify(response.body)).not.toContain('Private internal failure');
    } finally {
      requestLogSpy.mockRestore();
      errorLogSpy.mockRestore();
    }
  });
});
