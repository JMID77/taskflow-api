import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { BadRequestException, ClassSerializerInterceptor, ValidationPipe } from '@nestjs/common';
import { RequestContextInterceptor } from './core/database/request.context-interceptor';
import { ConfigService } from '@nestjs/config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // // Validation PIPE global
  // app.useGlobalPipes(
  //   new ValidationPipe({
  //     whitelist: true,              // supprime les champs non déclarés dans le DTO
  //     forbidNonWhitelisted: true,   // ou renvoie une erreur 400 s'il y en a
  //     transform: true,              // transforme le JSON en vraie instance du DTO
  //   }),
  // );
  
 app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // Supprime les propriétés qui ne sont pas dans le DTO
      forbidNonWhitelisted: true, // Rejette la requête si des champs inconnus sont présents
      transform: true, // Transforme automatiquement les types (ex: string en number)
      exceptionFactory: (errors) => {
        // Ce log s'affichera dans ton terminal NestJS
        console.log(
          'ERREUR DE VALIDATION DETECTÉE :',
          JSON.stringify(errors, null, 2),
        );
        return new BadRequestException(errors);
      },
    }),
  );

  app.useGlobalInterceptors(app.get(RequestContextInterceptor), new ClassSerializerInterceptor(app.get(Reflector)));

  
  app.setGlobalPrefix('api/v1');
  
  // Récupérer l'instance globale de ConfigService
  const configService = app.get(ConfigService);
  
  // Lire le port proprement
  const port = configService.get<number>('PORT', 3000);
  await app.listen(port);
}
void bootstrap();
