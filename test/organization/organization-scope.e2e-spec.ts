import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { In, Repository } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { setupApp } from '../../src/app.setup';
import { OrganizationMembership, OrganizationRole } from '../../src/organizations/entities/organization-membership.entity';
import { Organization } from '../../src/organizations/entities/organization.entity';
import { Project } from '../../src/projects/entities/project.entity';
import { User, UserRole } from '../../src/users/entities/user.entity';
import { createUser, loginAs } from '../helpers/users';

type Agent = ReturnType<typeof request.agent>;

describe('Organisation : isolation des ressources', () => {
  let app: INestApplication;
  let organizationRepo: Repository<Organization>;
  let membershipRepo: Repository<OrganizationMembership>;
  let projectRepo: Repository<Project>;
  let userRepo: Repository<User>;
  let users: User[] = [];
  let owner: Agent;
  let legacyManager: Agent;
  let organizationManager: Agent;
  let isolatedMember: User;
  let organizationId: number;
  let projectId: number;
  let taskId: number;

  const api = '/api/v1';
  const tag = Date.now();

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();

    organizationRepo = app.get(getRepositoryToken(Organization));
    membershipRepo = app.get(getRepositoryToken(OrganizationMembership));
    projectRepo = app.get(getRepositoryToken(Project));
    userRepo = app.get(getRepositoryToken(User));

    const historicalOrganization = await organizationRepo.findOneByOrFail({
      name: 'Organisation historique',
    });
    const ownerUser = await createUser(app, UserRole.ADMIN, `scope-owner-${tag}`);
    const legacyManagerUser = await createUser(app, UserRole.MANAGER, `scope-legacy-manager-${tag}`);
    const managerUser = await createUser(app, UserRole.MANAGER, `scope-manager-${tag}`);
    isolatedMember = await createUser(app, UserRole.MEMBER, `scope-member-${tag}`);
    users = [ownerUser, legacyManagerUser, managerUser, isolatedMember];

    owner = request.agent(app.getHttpServer());
    await owner
      .post(`${api}/auth/sign-in`)
      .send({ email: ownerUser.email, password: 'Password123!' })
      .expect(200);
    const createdOrganization = await owner
      .post(`${api}/organizations`)
      .send({ name: `Scope ${tag}` })
      .expect(201);
    organizationId = Number(createdOrganization.body.id);

    for (const user of [managerUser, isolatedMember]) {
      await membershipRepo.delete({
        organization: { id: historicalOrganization.id },
        user: { id: user.id },
      });
    }
    await membershipRepo.save([
      membershipRepo.create({
        organization: { id: organizationId } as Organization,
        user: managerUser,
        role: OrganizationRole.MANAGER,
      }),
      membershipRepo.create({
        organization: { id: organizationId } as Organization,
        user: isolatedMember,
        role: OrganizationRole.MEMBER,
      }),
    ]);

    legacyManager = await loginAs(app, legacyManagerUser);
    organizationManager = await loginAs(app, managerUser);
    const project = await owner
      .post(`${api}/projects`)
      .set('x-organization-id', String(organizationId))
      .send({ name: `Project ${tag}`, manager_id: Number(managerUser.id) })
      .expect(201);
    projectId = Number(project.body.id);

    const task = await organizationManager
      .post(`${api}/tasks`)
      .send({
        title: `Task ${tag}`,
        project_id: projectId,
        owner_id: Number(isolatedMember.id),
      })
      .expect(201);
    taskId = Number(task.body.id);
  });

  afterAll(async () => {
    if (app) {
      if (organizationId) {
        await projectRepo
          .createQueryBuilder()
          .delete()
          .where('"organization_id" = :organizationId', { organizationId })
          .execute();
      }
      if (users.length > 0) {
        await userRepo.delete({ id: In(users.map((user) => user.id)) });
      }
      if (organizationId) {
        await organizationRepo.delete({ id: organizationId });
      }
      await app.close();
    }
  });

  it('creates an organization for an OWNER and requires selection when there are several', async () => {
    const response = await owner.get(`${api}/organizations`).expect(200);
    expect(response.body.some((organization: { id: string }) => Number(organization.id) === organizationId)).toBe(true);
    await owner.get(`${api}/projects`).expect(400);
  });

  it('scopes projects, tasks, and member lookups to the selected organization', async () => {
    await organizationManager.get(`${api}/projects/${projectId}`).expect(200);
    await organizationManager.get(`${api}/tasks/${taskId}`).expect(200);

    await legacyManager.get(`${api}/projects/${projectId}`).expect(404);
    await legacyManager
      .get(`${api}/projects/${projectId}`)
      .set('x-organization-id', String(organizationId))
      .expect(404);
    await legacyManager
      .get(`${api}/tasks/${taskId}`)
      .set('x-organization-id', String(organizationId))
      .expect(404);
    await legacyManager
      .get(`${api}/users/${isolatedMember.id}`)
      .set('x-organization-id', String(organizationId))
      .expect(404);
  });
});
