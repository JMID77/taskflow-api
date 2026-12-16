import { plainToInstance } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  ValidateIf,
  validateSync,
} from 'class-validator';

enum Environment {
  Development = 'DEV',
  Production = 'PROD',
  Test = 'test',
}

// Surbase du .env (Variable d'environnement)
class EnvironmentVariables {
  // Environnement lancé
  @IsEnum(Environment)
  NODE_ENV: Environment;

  // Port backend
  @IsNumber()
  PORT: number;

  // Accès DB PG
  @IsString()
  DB_HOST: string;

  @IsNumber()
  DB_PORT: number;

  @IsString()
  DB_USERNAME: string;

  @IsString()
  DB_PASSWORD: string;

  @IsString()
  DB_DATABASE: string;

  @IsIn(['true', 'false'])
  DB_SYNCHRONIZE = 'false';

  @IsIn(['true', 'false'])
  DB_LOGGING = 'false';

  // Configurations pour Mailpit (Boite de réception fictive)
  @IsString()
  MAIL_HOST: string;

  @IsNumber()
  MAIL_PORT: number;

  @IsString()
  MAIL_FROM: string;

  @IsIn(['true', 'false'])
  MAIL_SECURE = 'false';

  @ValidateIf((environment: EnvironmentVariables) => Boolean(environment.MAIL_PASSWORD))
  @IsString()
  @IsNotEmpty()
  MAIL_USER?: string;

  @ValidateIf((environment: EnvironmentVariables) => Boolean(environment.MAIL_USER))
  @IsString()
  @IsNotEmpty()
  MAIL_PASSWORD?: string;

  @IsString()
  APP_URL: string;

  @IsOptional()
  @IsString()
  FRONTEND_URL = 'http://localhost:4200';

  @IsOptional()
  @Matches(/^\d+[smhd]$/, { message: 'SESSION_IDLE_TTL doit ressembler à 7d, 12h, 30m ou 45s' })
  SESSION_IDLE_TTL: string = '7d';

  @IsOptional()
  @Matches(/^\d+[smhd]$/, { message: 'SESSION_TOUCH_INTERVAL doit ressembler à 1m ou 30s' })
  SESSION_TOUCH_INTERVAL: string = '1m';
  
  @IsOptional()
  @Matches(/^\d+[smhd]$/, { message: 'SESSION_IDLE_TTL doit ressembler à 14d, 12h, 30m ou 45s' })
  SESSION_ABSOLUTE_TTL: string = '14d';
}

export function validate(config: Record<string, any>) {
  // Convertit l'objet brut en instance de classe
  const validatedConfig = plainToInstance(
    EnvironmentVariables,
    config,
    { enableImplicitConversion: true } // Convertit les chaînes "3000" en Number
  );

  const errors = validateSync(validatedConfig, { skipMissingProperties: false });

  if (errors.length > 0) {
    throw new Error(`Erreur de validation du .env : ${errors.toString()}`);
  }
  return validatedConfig;
}
