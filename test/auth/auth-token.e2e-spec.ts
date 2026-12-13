import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { AuthTokenService } from '../../src/auth/auth.token-service';
import { AuthToken, AuthTokenType } from '../../src/auth/entity/auth.token';
import { User } from '../../src/users/entities/user.entity';

/*
>> npm run test:e2e -- auth/auth-token
*/

describe('AuthTokenService', () => {
  let app: INestApplication;
  let service: AuthTokenService;
  let tokenRepo: Repository<AuthToken>;
  let userRepo: Repository<User>;
  let userId: number;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();

    service = app.get(AuthTokenService);
    tokenRepo = app.get(getRepositoryToken(AuthToken));
    userRepo = app.get(getRepositoryToken(User));

    // Utilisateur jetable pour le test (adapte les champs à ton entity User)
    const user = await userRepo.save(
      userRepo.create({
        email: `test-token-${Date.now()}@example.com`,
        // ...les autres champs obligatoires de ton entity User
      }),
    );
    userId = user.id;
  });

  afterAll(async () => {
    await userRepo.delete({ id: userId }); // le CASCADE supprime aussi ses jetons
    await app.close();
  });

  it('create puis consume renvoie le userId', async () => {
    const token = await service.create(userId, AuthTokenType.EMAIL_VERIFICATION);
    expect(await service.consume(token, AuthTokenType.EMAIL_VERIFICATION)).toBe(userId);
  });

  it('un jeton ne sert qu’une fois', async () => {
    const token = await service.create(userId, AuthTokenType.EMAIL_VERIFICATION);
    await service.consume(token, AuthTokenType.EMAIL_VERIFICATION);
    expect(await service.consume(token, AuthTokenType.EMAIL_VERIFICATION)).toBeNull();
  });

  it('un jeton expiré est refusé', async () => {
    const token = await service.create(userId, AuthTokenType.EMAIL_VERIFICATION);
    await tokenRepo.update({ userId }, { expiresAt: new Date(Date.now() - 1000) });
    expect(await service.consume(token, AuthTokenType.EMAIL_VERIFICATION)).toBeNull();
  });

  it('un mauvais type est refusé', async () => {
    const token = await service.create(userId, AuthTokenType.EMAIL_VERIFICATION);
    expect(await service.consume(token, AuthTokenType.PASSWORD_RESET)).toBeNull();
  });
});