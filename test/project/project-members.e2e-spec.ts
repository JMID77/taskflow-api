import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { In, Repository } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { setupApp } from '../../src/app.setup';
import { Project } from '../../src/projects/entities/project.entity';
import { User, UserRole } from '../../src/users/entities/user.entity';
import { createUser, loginAs } from '../helpers/users';

type Agent = ReturnType<typeof request.agent>;

describe('Project member assignments', () => {
  let app: INestApplication;
  let projectRepo: Repository<Project>;
  let userRepo: Repository<User>;
  let users: User[];
  let owner: Agent;
  let managerA: Agent;
  let managerB: Agent;
  let member: Agent;
  let managerAUser: User;
  let managerBUser: User;
  let memberUser: User;
  let projectAId: number;
  let projectBId: number;

  const api = '/api/v1/projects';
  const tag = Date.now();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();
    projectRepo = app.get(getRepositoryToken(Project));
    userRepo = app.get(getRepositoryToken(User));

    const [ownerUser, firstManager, secondManager, organizationMember] = await Promise.all([
      createUser(app, UserRole.ADMIN, `project-owner-${tag}`),
      createUser(app, UserRole.MANAGER, `project-manager-a-${tag}`),
      createUser(app, UserRole.MANAGER, `project-manager-b-${tag}`),
      createUser(app, UserRole.MEMBER, `project-member-${tag}`),
    ]);
    users = [ownerUser, firstManager, secondManager, organizationMember];
    managerAUser = firstManager;
    managerBUser = secondManager;
    memberUser = organizationMember;

    [owner, managerA, managerB, member] = await Promise.all(
      users.map((user) => loginAs(app, user)),
    );

    const [projectA, projectB] = await Promise.all([
      managerA.post(api).send({ name: `Project A ${tag}` }).expect(201),
      managerB.post(api).send({ name: `Project B ${tag}` }).expect(201),
    ]);
    projectAId = Number(projectA.body.id);
    projectBId = Number(projectB.body.id);
  });

  afterAll(async () => {
    if (projectRepo && users?.length) {
      await projectRepo.delete({ manager: { id: In(users.map((user) => user.id)) } });
      await userRepo.delete({ id: In(users.map((user) => user.id)) });
    }
    await app?.close();
  });

  it('lets a manager add an organization member only to their own project', async () => {
    await managerA
      .post(`${api}/${projectAId}/members`)
      .send({ user_id: Number(memberUser.id) })
      .expect(201)
      .expect(({ body }) => {
        expect(body.projectId).toBe(String(projectAId));
        expect(body.userId).toBe(String(memberUser.id));
      });

    await managerA
      .get(`${api}/${projectAId}`)
      .expect(200)
      .expect(({ body }) => {
        expect(body.members).toEqual([
          expect.objectContaining({
            id: String(memberUser.id),
            email: memberUser.email,
            role: 'MEMBER',
          }),
        ]);
      });

    await managerA
      .post(`${api}/${projectAId}/members`)
      .send({ user_id: Number(memberUser.id) })
      .expect(409);
    await managerA
      .post(`${api}/${projectBId}/members`)
      .send({ user_id: Number(memberUser.id) })
      .expect(404);
    await member
      .post(`${api}/${projectAId}/members`)
      .send({ user_id: Number(memberUser.id) })
      .expect(403);
  });

  it('lets an owner reassign a project to another manager in the organization', async () => {
    await owner
      .patch(`${api}/${projectAId}`)
      .send({ manager_id: Number(managerBUser.id) })
      .expect(200)
      .expect(({ body }) => {
        expect(Number(body.manager.id)).toBe(Number(managerBUser.id));
      });

    await owner
      .patch(`${api}/${projectAId}`)
      .send({ manager_id: Number(managerAUser.id) })
      .expect(200);
  });
});
