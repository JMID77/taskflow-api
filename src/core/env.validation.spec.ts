import { validate } from './env.validation';

const requiredEnvironment = {
  NODE_ENV: 'DEV',
  PORT: '3000',
  DB_HOST: 'postgres',
  DB_PORT: '5432',
  DB_USERNAME: 'app_user',
  DB_PASSWORD: 'example',
  DB_DATABASE: 'taskflow',
  MAIL_HOST: 'mailpit',
  MAIL_PORT: '1025',
  MAIL_FROM: 'Taskflow <no-reply@taskflow.local>',
  APP_URL: 'http://localhost:3000',
};

describe('environment validation', () => {
  it('defaults database synchronization and logging to false', () => {
    const config = validate(requiredEnvironment);

    expect(config.DB_SYNCHRONIZE).toBe('false');
    expect(config.DB_LOGGING).toBe('false');
    expect(config.MAIL_SECURE).toBe('false');
    expect(config.FRONTEND_URL).toBe('http://localhost:4200');
  });

  it('accepts explicit boolean strings and rejects invalid values', () => {
    const config = validate({
      ...requiredEnvironment,
      DB_SYNCHRONIZE: 'true',
      DB_LOGGING: 'false',
    });

    expect(config.DB_SYNCHRONIZE).toBe('true');
    expect(config.DB_LOGGING).toBe('false');
    expect(() => validate({
      ...requiredEnvironment,
      DB_SYNCHRONIZE: 'yes',
    })).toThrow(/Erreur de validation/);
  });

  it('accepts SMTP authentication only when both credentials are provided', () => {
    expect(() => validate({
      ...requiredEnvironment,
      MAIL_USER: 'smtp-user',
      MAIL_PASSWORD: 'smtp-password',
      MAIL_SECURE: 'true',
    })).not.toThrow();

    expect(() => validate({
      ...requiredEnvironment,
      MAIL_USER: 'smtp-user',
    })).toThrow(/Erreur de validation/);

    expect(() => validate({
      ...requiredEnvironment,
      MAIL_PASSWORD: 'smtp-password',
    })).toThrow(/Erreur de validation/);
  });
});
