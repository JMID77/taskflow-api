import { INestApplication } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { PasswordHasher } from '@nestjs/authentication';
import request from 'supertest';
import { User, UserRole } from '../../src/users/entities/user.entity';
import { UserSystemRole } from '../../src/users/entities/user.entity';
import {
  OrganizationMembership,
  OrganizationRole,
} from '../../src/organizations/entities/organization-membership.entity';
import { Organization } from '../../src/organizations/entities/organization.entity';
import { DataSource } from 'typeorm';

export const TEST_PASSWORD = 'Password123!';

export async function getHistoricalOrganization(
  app: INestApplication,
): Promise<Organization> {
  const dataSource = app.get(DataSource);
  return dataSource.transaction(async (manager) => {
    await manager.query('SELECT pg_advisory_xact_lock(1749281234)');
    const organizations = manager.getRepository(Organization);
    const existing = await organizations.findOneBy({
      name: 'Organisation historique',
    });
    return (
      existing ??
      organizations.save(
        organizations.create({ name: 'Organisation historique' }),
      )
    );
  });
}

export async function createUser(
  app: INestApplication,
  role: UserRole,
  tag: string,
) {
  const repo = app.get(getRepositoryToken(User));
  const membershipRepo = app.get(getRepositoryToken(OrganizationMembership));
  const hasher = app.get(PasswordHasher, { strict: false });
  const organization = await getHistoricalOrganization(app);
  const user = await repo.save(
    repo.create({
      email: `test-${tag}-${Date.now()}@example.com`,
      passwordHash: await hasher.hash(TEST_PASSWORD),
      role,
      systemRole: UserSystemRole.USER,
      emailVerified: true,
      emailVerifiedAt: new Date(),
    }),
  );
  await membershipRepo.save(
    membershipRepo.create({
      organization,
      user,
      role:
        role === UserRole.ADMIN
          ? OrganizationRole.OWNER
          : role === UserRole.MANAGER
            ? OrganizationRole.MANAGER
            : OrganizationRole.MEMBER,
    }),
  );
  return user;
}

/** Un « agent » conserve le cookie de session entre les requêtes. */
export async function loginAs(app: INestApplication, user: User) {
  const agent = request.agent(app.getHttpServer());
  await agent
    .post('/api/v1/auth/sign-in')
    .send({ email: user.email, password: TEST_PASSWORD })
    .expect(200);
  return agent;
}
