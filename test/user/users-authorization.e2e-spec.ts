import { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { getRepositoryToken } from "@nestjs/typeorm";
import { Repository, In } from "typeorm";
import { AppModule } from "../../src/app.module";
import { setupApp } from "../../src/app.setup";
import { User, UserRole } from "../../src/users/entities/user.entity";
import { createUser, loginAs } from "../helpers/users";
import * as request from 'supertest';

/*
>> npm run test:e2e -- user/users-authorization
*/

type Agent = ReturnType<typeof request.agent>;

describe('Utilisateurs : autorisation', () => {
  let app: INestApplication;
  let userRepo: Repository<User>;
  let users: User[];
  let admin: Agent, manager: Agent, member: Agent;
  let adminUser: User, managerUser: User, memberUser: User;
  const api = '/api/v1/users';

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    userRepo = app.get(getRepositoryToken(User));

    [adminUser, managerUser, memberUser] = await Promise.all([
      createUser(app, UserRole.ADMIN, 'admin'),
      createUser(app, UserRole.MANAGER, 'mgr'),
      createUser(app, UserRole.MEMBER, 'mem'),
    ]);
    users = [adminUser, managerUser, memberUser];
    [admin, manager, member] = await Promise.all(users.map((u) => loginAs(app, u)));
  });

  afterAll(async () => {
    await userRepo.delete({ id: In(users.map((u) => u.id)) });
    await app.close();
  });

  it('un MEMBER n’a accès à rien', async () => {
    await member.get(api).expect(403);
    await member.get(`${api}/${memberUser.id}`).expect(403);
    await member.post(api).send({
      email: `member-create-${Date.now()}@example.com`,
      password_hash: 'ValidPassword123!',
      role: UserRole.MEMBER,
    }).expect(403);
    await member.patch(`${api}/${memberUser.id}`).send({}).expect(403);
    await member.delete(`${api}/${memberUser.id}`).expect(403);
  });

  it('un MANAGER ne liste que des MEMBER', async () => {
    const res = await manager.get(api).expect(200);
    expect(res.body.length).toBeGreaterThan(0);
    expect(res.body.every((u: any) => u.role === UserRole.MEMBER)).toBe(true);
  });

  it('un MANAGER lit un MEMBER, pas un autre rôle', async () => {
    await manager.get(`${api}/${memberUser.id}`).expect(200);
    await manager.get(`${api}/${adminUser.id}`).expect(404);
    await manager.get(`${api}/${managerUser.id}`).expect(404);
  });

  it('un MANAGER ne crée, ne modifie, ne supprime personne', async () => {
    await manager.post(api).send({
      email: `manager-create-${Date.now()}@example.com`,
      password_hash: 'ValidPassword123!',
      role: UserRole.MEMBER,
    }).expect(403);
    await manager.patch(`${api}/${memberUser.id}`).send({}).expect(403);
    await manager.delete(`${api}/${memberUser.id}`).expect(403);
  });

  it('l’OWNER voit tous les rôles de son organisation', async () => {
    const res = await admin.get(api).expect(200);
    const roles = new Set(res.body.map((u: any) => u.role));
    expect(roles.has('OWNER')).toBe(true);
    expect(roles.has('MANAGER')).toBe(true);
    expect(roles.has('MEMBER')).toBe(true);
    await admin.get(`${api}/${managerUser.id}`).expect(200);
  });

  it('attribue les écritures HTTP au bon utilisateur', async () => {
    const secondAdmin = await createUser(app, UserRole.ADMIN, 'audit-updater');
    users.push(secondAdmin);
    const secondAdminAgent = await loginAs(app, secondAdmin);
    const created = await admin.post(api).send({
      email: `audit-target-${Date.now()}@example.com`,
      password_hash: 'AuditPassword123!',
      role: UserRole.MEMBER,
      display_name: 'Audit Target',
    }).expect(201);
    const targetId = Number(created.body.id);
    const afterInsert = await userRepo.findOneByOrFail({ id: targetId });
    users.push(afterInsert);

    expect(afterInsert.createBy).toBe(Number(adminUser.id));
    expect(afterInsert.updateBy).toBe(Number(adminUser.id));

    await secondAdminAgent.patch(`${api}/${targetId}`)
      .send({ display_name: 'Updated Target' })
      .expect(200);

    const afterUpdate = await userRepo.findOneByOrFail({ id: targetId });
    expect(afterUpdate.createBy).toBe(Number(adminUser.id));
    expect(afterUpdate.updateBy).toBe(Number(secondAdmin.id));
  });

  it('utilise l’acteur système hors contexte HTTP', async () => {
    const systemUser = await createUser(app, UserRole.MEMBER, 'audit-system');
    users.push(systemUser);
    expect(systemUser.createBy).toBe(0);
    expect(systemUser.updateBy).toBe(0);

    systemUser.displayName = 'Updated outside request';
    await userRepo.save(systemUser);

    const updated = await userRepo.findOneByOrFail({ id: systemUser.id });
    expect(updated.updateBy).toBe(0);

    users.push(updated);
  });
});