import { NestFactory, Reflector } from '@nestjs/core';
import { AppModule } from './app.module';
import { setupApp } from './app.setup';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const port = setupApp(app);
  await app.listen(port);
}
void bootstrap();
