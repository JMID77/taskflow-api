import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { Repository } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { setupApp } from '../../src/app.setup';
import { User, UserRole } from '../../src/users/entities/user.entity';
import { createUser, loginAs } from '../helpers/users';

describe('Session de compte', () => {
  let app: INestApplication;
  let userRepo: Repository<User>;
  let user: User;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();

    userRepo = app.get(getRepositoryToken(User));
    user = await createUser(app, UserRole.MEMBER, 'sign-out');
    user.displayName = 'Session Member';
    await userRepo.save(user);
  });

  afterAll(async () => {
    if (user) {
      await userRepo.delete({ id: user.id });
    }
    if (app) {
      await app.close();
    }
  });

  it('expose le profil, puis ferme la session courante', async () => {
    const agent = await loginAs(app, user);
    const profile = await agent.get('/api/v1/me').expect(200);
    expect(profile.body).toMatchObject({
      id: String(user.id),
      email: user.email,
      displayName: user.displayName,
      emailVerified: true,
      role: UserRole.MEMBER,
    });

    const response = await agent.post('/api/v1/auth/sign-out').expect(200);
    expect(response.body.message).toBeDefined();
    expect(response.headers['set-cookie']).toBeDefined();
    await agent.get('/api/v1/me').expect(401);
  });

  it('refuse la déconnexion sans session authentifiée', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/sign-out')
      .expect(401);
  });
});
