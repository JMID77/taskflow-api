import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { createHash } from 'node:crypto';
import request from 'supertest';
import { In, Repository } from 'typeorm';
import { AppModule } from '../../src/app.module';
import { setupApp } from '../../src/app.setup';
import { MailService } from '../../src/core/mail/mail-service';
import { OrganizationMembership, OrganizationRole } from '../../src/organizations/entities/organization-membership.entity';
import { Organization } from '../../src/organizations/entities/organization.entity';
import { OrganizationInvitation } from '../../src/organizations/entities/organization-invitation.entity';
import { ProjectMember } from '../../src/projects/entities/project-member.entity';
import { Project } from '../../src/projects/entities/project.entity';
import { User, UserRole } from '../../src/users/entities/user.entity';
import { createUser, loginAs, TEST_PASSWORD } from '../helpers/users';

type Agent = ReturnType<typeof request.agent>;

describe('Invitations', () => {
  let app: INestApplication;
  let organizationRepo: Repository<Organization>;
  let membershipRepo: Repository<OrganizationMembership>;
  let invitationRepo: Repository<OrganizationInvitation>;
  let projectRepo: Repository<Project>;
  let projectMemberRepo: Repository<ProjectMember>;
  let userRepo: Repository<User>;
  let mail: {
    sendOrganizationInvitationEmail: jest.Mock;
    sendProjectInvitationEmail: jest.Mock;
  };
  let users: User[] = [];
  let organizationIds: number[] = [];
  let projectIds: number[] = [];
  let owner: Agent;
  let organizationId: number;
  let organizationToken: string;
  let projectToken: string;
  const organizationTokens = new Map<string, string>();
  let manager: Agent;

  const api = '/api/v1';
  const tag = Date.now();

  beforeAll(async () => {
    mail = {
      sendOrganizationInvitationEmail: jest.fn(async (_email, token) => {
        organizationToken = token;
        organizationTokens.set(_email, token);
      }),
      sendProjectInvitationEmail: jest.fn(async (_email, token) => {
        projectToken = token;
      }),
    };
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(MailService)
      .useValue(mail)
      .compile();
    app = moduleRef.createNestApplication();
    setupApp(app);
    await app.init();

    organizationRepo = app.get(getRepositoryToken(Organization));
    membershipRepo = app.get(getRepositoryToken(OrganizationMembership));
    invitationRepo = app.get(getRepositoryToken(OrganizationInvitation));
    projectRepo = app.get(getRepositoryToken(Project));
    projectMemberRepo = app.get(getRepositoryToken(ProjectMember));
    userRepo = app.get(getRepositoryToken(User));

    const ownerUser = await createUser(app, UserRole.ADMIN, `invite-owner-${tag}`);
    const managerUser = await createUser(app, UserRole.MANAGER, `invite-manager-${tag}`);
    const memberUser = await createUser(app, UserRole.MEMBER, `invite-member-${tag}`);
    users = [ownerUser, managerUser, memberUser];
    owner = await loginAs(app, ownerUser);

    const organization = await owner
      .post(`${api}/organizations`)
      .send({ name: `Invitation ${tag}` })
      .expect(201);
    organizationId = Number(organization.body.id);
    organizationIds.push(organizationId);

    const historicalOrganization = await organizationRepo.findOneByOrFail({
      name: 'Organisation historique',
    });
    await membershipRepo.delete({
      organization: { id: historicalOrganization.id },
      user: { id: In([managerUser.id, memberUser.id]) },
    });
    await membershipRepo.save([
      membershipRepo.create({
        organization: { id: organizationId } as Organization,
        user: managerUser,
        role: OrganizationRole.MANAGER,
      }),
      membershipRepo.create({
        organization: { id: organizationId } as Organization,
        user: memberUser,
        role: OrganizationRole.MEMBER,
      }),
    ]);

    await owner
      .post(`${api}/organizations/invitations`)
      .set('x-organization-id', String(organizationId))
      .send({ email: `new-${tag}@example.com`, role: OrganizationRole.MANAGER })
      .expect(201);

    const project = await owner
      .post(`${api}/projects`)
      .set('x-organization-id', String(organizationId))
      .send({ name: `Invitation project ${tag}`, manager_id: Number(managerUser.id) })
      .expect(201);
    projectIds.push(Number(project.body.id));

    manager = await loginAs(app, managerUser);
    await manager
      .post(`${api}/projects/${project.body.id}/invitations`)
      .set('x-organization-id', String(organizationId))
      .send({ email: memberUser.email })
      .expect(201);
  });

  afterAll(async () => {
    if (!app) return;
    if (organizationIds.length > 0) {
      await projectRepo.delete({ organization: { id: In(organizationIds) } });
      await organizationRepo.delete({ id: In(organizationIds) });
    }
    await userRepo.delete({ email: `new-${tag}@example.com` });
    if (users.length > 0) {
      await userRepo.delete({ id: In(users.map((user) => user.id)) });
    }
    await invitationRepo.delete({ email: `new-${tag}@example.com` });
    await invitationRepo.delete({ email: `member-invite-${tag}@example.com` });
    await userRepo.delete({ email: `member-invite-${tag}@example.com` });
    await projectMemberRepo.delete({ project: { id: In(projectIds) } });
    await app.close();
  });

  it('creates a verified account and organization membership from an owner invitation', async () => {
    await request(app.getHttpServer())
      .post(`${api}/organizations/invitations/accept`)
      .send({
        token: organizationToken,
        displayName: 'Invited Manager',
        password: TEST_PASSWORD,
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.email).toBe(`new-${tag}@example.com`);
        expect(body.organizationId).toBe(String(organizationId));
        expect(body.role).toBe(OrganizationRole.MANAGER);
      });

    const invitedUser = await userRepo.findOneByOrFail({ email: `new-${tag}@example.com` });
    expect(invitedUser.emailVerified).toBe(true);
    expect(
      await membershipRepo.existsBy({
        organization: { id: organizationId },
        user: { id: invitedUser.id },
        role: OrganizationRole.MANAGER,
      }),
    ).toBe(true);
    const storedInvitation = await invitationRepo.findOneBy({
      tokenHash: createHash('sha256').update(organizationToken).digest('hex'),
    });
    expect(storedInvitation?.acceptedAt).toBeInstanceOf(Date);
    await request(app.getHttpServer())
      .post(`${api}/organizations/invitations/accept`)
      .send({ token: organizationToken })
      .expect(400);
  });

  it('lets a manager invite organization members but not other managers', async () => {
    const email = `member-invite-${tag}@example.com`;
    await manager
      .post(`${api}/organizations/invitations`)
      .set('x-organization-id', String(organizationId))
      .send({ email, role: OrganizationRole.MEMBER })
      .expect(201);
    await manager
      .post(`${api}/organizations/invitations`)
      .set('x-organization-id', String(organizationId))
      .send({ email: `manager-invite-${tag}@example.com`, role: OrganizationRole.MANAGER })
      .expect(403);

    await request(app.getHttpServer())
      .post(`${api}/organizations/invitations/accept`)
      .send({
        token: organizationTokens.get(email),
        displayName: 'Invited Member',
        password: TEST_PASSWORD,
      })
      .expect(200)
      .expect(({ body }) => {
        expect(body.email).toBe(email);
        expect(body.role).toBe(OrganizationRole.MEMBER);
        expect(body.projectId).toBeNull();
      });

    const invitedUser = await userRepo.findOneByOrFail({ email });
    expect(
      await membershipRepo.existsBy({
        organization: { id: organizationId },
        user: { id: invitedUser.id },
        role: OrganizationRole.MEMBER,
      }),
    ).toBe(true);
    expect(
      await projectMemberRepo.existsBy({
        project: { id: projectIds[0] },
        user: { id: invitedUser.id },
      }),
    ).toBe(false);
  });

  it('lets a project manager invite an existing organization member to their project', async () => {
    const accepted = await request(app.getHttpServer())
      .post(`${api}/organizations/invitations/accept`)
      .send({ token: projectToken })
      .expect(200);
    expect(accepted.body.projectId).toBe(String(projectIds[0]));

    const member = users[2];
    expect(
      await projectMemberRepo.existsBy({
        project: { id: projectIds[0] },
        user: { id: member.id },
      }),
    ).toBe(true);
  });
});
