import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import * as request from 'supertest';
import { AppModule } from "../../src/app.module";
import { setupApp } from "../../src/app.setup";
import { User, UserRole } from "../../src/users/entities/user.entity";
import { MailService } from "../../src/core/mail/mail-service";
import { createUser } from "../helpers/users";
import { waitForMail } from "../helpers/mailpit";

/*
>> npm run test:e2e -- auth/password-reset
*/

describe('Mot de passe oublié', () => {
  let app: INestApplication;
  let userRepo: Repository<User>;
  let sendSpy: jest.SpyInstance;
  let user: User;
  const api = '/api/v1/auth';
  const newPassword = 'NouveauMotDePasse!2026';   // doit respecter les règles de SignUpDto
  let token: string;

  // Un agent neuf à chaque appel : pas de cookies partagés entre les requêtes
  const http = () => request.agent(app.getHttpServer());

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    userRepo = app.get(getRepositoryToken(User));
    sendSpy = jest.spyOn(app.get(MailService), 'sendPasswordResetEmail');
    user = await createUser(app, UserRole.MEMBER, 'reset');
  });

  afterAll(async () => {
    await userRepo.delete({ id: user.id });
    await app.close();
  });

  it('répond pareil que l’adresse existe ou non, et n’envoie un mail que si elle existe', async () => {
    const unknown = await http()
      .post(`${api}/forgot-password`).send({ email: `inconnu-${Date.now()}@example.com` }).expect(200);
    expect(sendSpy).not.toHaveBeenCalled();

    const known = await http()
      .post(`${api}/forgot-password`).send({ email: user.email }).expect(200);
    expect(sendSpy).toHaveBeenCalledTimes(1);
    expect(known.body).toEqual(unknown.body);

    const mail = await waitForMail(user.email);
    expect(mail).not.toBeNull();
    expect(mail.Subject).toBe('Réinitialisation de votre mot de passe');
    const tokenMatch = mail.Text.match(/\/reset-password\?token=([^\s]+)/);
    expect(tokenMatch).not.toBeNull();
    token = decodeURIComponent(tokenMatch[1]);
    expect(token).toBe(sendSpy.mock.calls[0][1]);
  });

  it('refuse un jeton invalide', () =>
    http()
      .post(`${api}/reset-password`).send({ token: 'jeton-bidon', password: newPassword }).expect(400));

  it('change le mot de passe avec un jeton valide, puis le jeton est consommé', async () => {
    await http()
      .post(`${api}/reset-password`).send({ token, password: newPassword }).expect(200);

    await http()
      .post(`${api}/sign-in`).send({ email: user.email, password: newPassword }).expect(200);

    await http()
      .post(`${api}/reset-password`).send({ token, password: newPassword }).expect(400);
  });

  it('une seconde demande invalide le jeton précédent', async () => {
    sendSpy.mockClear();
    await http().post(`${api}/forgot-password`).send({ email: user.email }).expect(200);
    const first = sendSpy.mock.calls[0][1];
    await http().post(`${api}/forgot-password`).send({ email: user.email }).expect(200);
    const second = sendSpy.mock.calls[1][1];

    await http().post(`${api}/reset-password`).send({ token: first, password: newPassword }).expect(400);
    await http().post(`${api}/reset-password`).send({ token: second, password: newPassword }).expect(200);
  });

  it('ferme les sessions ouvertes avant la réinitialisation', async () => {
    const newerPassword = 'EncoreUnAutre!Mdp2026';   // même règles que newPassword

    // Une session ouverte avant la réinitialisation
    const oldSession = http();
    await oldSession.post(`${api}/sign-in`).send({ email: user.email, password: newPassword }).expect(200);
    await oldSession.get('/api/v1/me').expect(200);

    // Réinitialisation depuis un autre navigateur
    sendSpy.mockClear();
    await http().post(`${api}/forgot-password`).send({ email: user.email }).expect(200);
    const resetToken = sendSpy.mock.calls[0][1];
    await http().post(`${api}/reset-password`).send({ token: resetToken, password: newerPassword }).expect(200);

    // L'ancienne session ne marche plus
    await oldSession.get('/api/v1/me').expect(401);
  });

  it('conserve la réponse générique si la livraison SMTP échoue', async () => {
    const unknown = await http()
      .post(`${api}/forgot-password`)
      .send({ email: `inconnu-${Date.now()}@example.com` })
      .expect(200);

    sendSpy.mockRejectedValueOnce(new Error('SMTP connection refused'));
    const failedDelivery = await http()
      .post(`${api}/forgot-password`)
      .send({ email: user.email })
      .expect(200);

    expect(failedDelivery.body).toEqual(unknown.body);
  });
});