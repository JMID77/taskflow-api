import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { AppModule } from "../../src/app.module";
import { setupApp } from "../../src/app.setup";
import { User, UserRole } from "../../src/users/entities/user.entity";
import { createUser, TEST_PASSWORD } from "../helpers/users";
import request from 'supertest';

describe('Sessions en base', () => {
  let app1: INestApplication;
  let app2: INestApplication;
  let user: User;

  const build = async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    return app;
  };

  beforeAll(async () => {
    app1 = await build();
    user = await createUser(app1, UserRole.MEMBER, 'session');
  });

  afterAll(async () => {
    await app2?.close();
    await app1?.close().catch(() => undefined); // déjà fermée dans le test
    // nettoyage à adapter : supprime l'utilisateur de test (et ses sessions via revokeAll si tu préfères)
  });

  it('une session ouverte survit au redémarrage de l’application', async () => {
    const login = await request(app1.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .send({ email: user.email, password: TEST_PASSWORD })
      .expect(200);
    const cookie = login.headers['set-cookie'];
    await app1.close(); // « redémarrage » : la mémoire de la première instance disparaît

    app2 = await build();
    await request(app2.getHttpServer()).get('/api/v1/me').set('Cookie', cookie).expect(200);
  });
});