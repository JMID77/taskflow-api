import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import request from 'supertest'; // même style d'import que ton app.e2e-spec.ts
import { AppModule } from '../../src/app.module';
import { setupApp } from '../../src/app.setup';
import { User } from '../../src/users/entities/user.entity';
import { waitForMail } from '../helpers/mailpit';

/*
>> npm run test:e2e -- core/email-verification
*/
describe('Vérification de l’email (parcours complet)', () => {
  let app: INestApplication;
  let userRepo: Repository<User>;

  const email = `test-flow-${Date.now()}@example.com`;
  const password = 'Password123!'; // adapte aux règles de ton SignUpDto
  const displayName = 'Test Flow User';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    // ⚠️ Applique ici la même configuration que main.ts
    // (préfixe /api/v1, session, ValidationPipe) : idéalement via setupApp(app)
    await app.init();
    userRepo = app.get(getRepositoryToken(User));
  });

  afterAll(async () => {
    await userRepo.delete({ email });
    await app.close();
  });

  let token: string;

  it('l’inscription réussit sans ouvrir de session', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-up')
      .send({ email, password, displayName })
      .expect(201);
    expect(res.body.emailVerified).toBe(false);
    expect(res.headers['set-cookie']).toBeUndefined();
    const user = await userRepo.findOneByOrFail({ email });
    expect(user.displayName).toBe(displayName);
  });

  it('la connexion est refusée tant que l’email n’est pas vérifié', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .send({ email, password })
      .expect(403);
  });

  it('un mail contenant un jeton est reçu', async () => {
    const mail = await waitForMail(email);
    expect(mail).not.toBeNull();
    const match = mail.Text.match(/token=([a-f0-9]+)/);
    expect(match).not.toBeNull();
    token = match[1];
  });

  it('le lien confirme l’adresse', async () => {
    const res = await request(app.getHttpServer())
      .get(`/api/v1/auth/verify-email?token=${token}`)
      .expect(200);
    expect(res.body.message).toBeDefined();
  });

  it('la connexion réussit ensuite et ouvre une session', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/sign-in')
      .send({ email, password })
      .expect(200);
    expect(res.headers['set-cookie']).toBeDefined();
  });

  it('un second clic sur le même lien est refusé', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/auth/verify-email?token=${token}`)
      .expect(400);
  });

  it('le renvoi répond pareil pour une adresse inconnue', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/v1/auth/resend-verification')
      .send({ email: 'inconnu@example.com' })
      .expect(200);
    expect(res.body.message).toBeDefined();
  });
});
