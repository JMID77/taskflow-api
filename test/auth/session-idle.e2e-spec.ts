import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { setupApp } from '../../src/app.setup';
import { User, UserRole } from '../../src/users/entities/user.entity';
import { createUser, loginAs } from '../helpers/users';

process.env.SESSION_IDLE_TTL = '2s'; // avant tout import de AppModule
process.env.SESSION_TOUCH_INTERVAL = '1s';

describe('Session inactive', () => {
  let app: INestApplication;
  let user: User;

  beforeAll(async () => {
    const { AppModule } = require('../../src/app.module');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    user = await createUser(app, UserRole.MEMBER, 'idle');
  });

  afterAll(async () => {
    if (app) await app.close();
  });

  it('une session inactive plus longtemps que le délai est refusée', async () => {
    const agent = await loginAs(app, user);
    await agent.get('/api/v1/me').expect(200);
    await new Promise((resolve) => setTimeout(resolve, 3000));
    await agent.get('/api/v1/me').expect(401);
  }, 10_000);
});