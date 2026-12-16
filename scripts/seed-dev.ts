import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import { NestFactory } from '@nestjs/core';
import { PasswordHasher } from '@nestjs/authentication';
import { DataSource, EntityManager } from 'typeorm';
import { AppModule } from '../src/app.module';
import { OrganizationMembership, OrganizationRole } from '../src/organizations/entities/organization-membership.entity';
import { Organization } from '../src/organizations/entities/organization.entity';
import { ProjectMember } from '../src/projects/entities/project-member.entity';
import { Project } from '../src/projects/entities/project.entity';
import { User, UserRole, UserSystemRole } from '../src/users/entities/user.entity';

type SeedAccount = {
  email: string;
  displayName: string;
  role: UserRole;
  systemRole: UserSystemRole;
  organizations: string[];
  membershipRole?: OrganizationRole;
};

const organizationSeeds = [
  {
    name: 'ORGA_TEST01',
    owners: ['owner01@test.be', 'owner02@test.be'],
    managers: ['manager01@test.be', 'manager02@test.be'],
    projectManagers: ['manager01@test.be', 'manager01@test.be', 'manager02@test.be'],
    members: ['member01@test.be', 'member02@test.be', 'member03@test.be', 'member04@test.be', 'member05@test.be'],
    projectMembers: [[], [0, 1], [2], [0], [1, 2]],
  },
  {
    name: 'ORGA_PROD01',
    owners: ['owner01@test.be', 'owner03@test.be'],
    managers: ['manager03@test.be', 'manager04@test.be'],
    projectManagers: ['manager03@test.be', 'manager03@test.be', 'manager04@test.be'],
    members: ['member06@test.be', 'member07@test.be', 'member08@test.be', 'member09@test.be', 'member10@test.be'],
    projectMembers: [[], [0, 1], [2], [0], [1, 2]],
  },
] as const;

const applicationTables = [
  'auth_token',
  'sessions',
  'organization_invitations',
  'project_members',
  'tasks',
  'projects',
  'organization_memberships',
  'organizations',
  'users',
];

function assertSafeTarget(): void {
  const host = process.env.DB_HOST?.toLowerCase();
  const localHosts = new Set(['localhost', '127.0.0.1', '::1', 'postgres', 'db']);
  if (process.env.NODE_ENV !== 'DEV') {
    throw new Error('Development seed refused: NODE_ENV must be DEV.');
  }
  if (!host || !localHosts.has(host)) {
    throw new Error('Development seed refused: DB_HOST must point to a local development database.');
  }
  if (process.env.DB_SYNCHRONIZE === 'true') {
    throw new Error('Development seed refused while DB_SYNCHRONIZE is enabled.');
  }
  if (!process.argv.includes('--confirm-reset')) {
    throw new Error('This resets all application data. Re-run with --confirm-reset to proceed.');
  }
}

function account(
  email: string,
  organization: string | null,
  role: UserRole,
  membershipRole?: OrganizationRole,
): SeedAccount {
  return {
    email,
    displayName: email.split('@')[0],
    role,
    systemRole: UserSystemRole.USER,
    organizations: organization ? [organization] : [],
    membershipRole,
  };
}

function buildAccounts(): SeedAccount[] {
  const accounts: SeedAccount[] = [
    {
      email: 'admin01@test.be',
      displayName: 'admin01',
      role: UserRole.MEMBER,
      systemRole: UserSystemRole.SYSTEM,
      organizations: ['Toutes les organisations'],
    },
  ];
  const accountsByEmail = new Map(accounts.map((spec) => [spec.email, spec]));

  for (const organization of organizationSeeds) {
    const organizationAccounts = [
      ...organization.owners.map((email) =>
        account(email, organization.name, UserRole.ADMIN, OrganizationRole.OWNER),
      ),
      ...organization.managers.map((email) =>
        account(email, organization.name, UserRole.MANAGER, OrganizationRole.MANAGER),
      ),
      ...organization.members.map((email) =>
        account(email, organization.name, UserRole.MEMBER, OrganizationRole.MEMBER),
      ),
    ];

    for (const spec of organizationAccounts) {
      const existing = accountsByEmail.get(spec.email);
      if (existing) {
        existing.organizations.push(organization.name);
      } else {
        accountsByEmail.set(spec.email, spec);
      }
    }
  }

  return [...accountsByEmail.values()];
}

async function seedData(
  manager: EntityManager,
  passwordHashes: Map<string, string>,
): Promise<Map<string, User>> {
  const userRepo = manager.getRepository(User);
  const organizationRepo = manager.getRepository(Organization);
  const membershipRepo = manager.getRepository(OrganizationMembership);
  const projectRepo = manager.getRepository(Project);
  const projectMemberRepo = manager.getRepository(ProjectMember);
  const users = new Map<string, User>();

  for (const spec of buildAccounts()) {
    const user = await userRepo.save(
      userRepo.create({
        email: spec.email,
        displayName: spec.displayName,
        passwordHash: passwordHashes.get(spec.email)!,
        role: spec.role,
        systemRole: spec.systemRole,
        emailVerified: true,
        emailVerifiedAt: new Date(),
      }),
    );
    users.set(spec.email, user);
  }

  for (const organizationSeed of organizationSeeds) {
    const organization = await organizationRepo.save(
      organizationRepo.create({ name: organizationSeed.name }),
    );
    const members = [
      ...organizationSeed.owners.map((email) => ({
        email,
        role: OrganizationRole.OWNER,
      })),
      ...organizationSeed.managers.map((email) => ({
        email,
        role: OrganizationRole.MANAGER,
      })),
      ...organizationSeed.members.map((email) => ({
        email,
        role: OrganizationRole.MEMBER,
      })),
    ];

    await membershipRepo.save(
      members.map(({ email, role }) =>
        membershipRepo.create({
          organization,
          user: users.get(email)!,
          role,
        }),
      ),
    );

    const projects: Project[] = [];
    for (let index = 0; index < 3; index += 1) {
      projects.push(
        await projectRepo.save(
          projectRepo.create({
            name: `${organizationSeed.name} - Projet ${String(index + 1).padStart(2, '0')}`,
            organization,
            manager: users.get(organizationSeed.projectManagers[index])!,
          }),
        ),
      );
    }

    for (const [memberIndex, email] of organizationSeed.members.entries()) {
      const member = users.get(email)!;
      const linkedProjects = organizationSeed.projectMembers[memberIndex];
      if (linkedProjects.length > 0) {
        await projectMemberRepo.save(
          linkedProjects.map((projectIndex) =>
            projectMemberRepo.create({ project: projects[projectIndex], user: member }),
          ),
        );
      }
    }
  }

  return users;
}

async function main(): Promise<void> {
  assertSafeTarget();
  const app = await NestFactory.createApplicationContext(AppModule, { logger: false });
  try {
    const dataSource = app.get(DataSource);
    const passwordHasher = app.get(PasswordHasher, { strict: false });
    const accounts = buildAccounts();
    const passwords = new Map(
      accounts.map((spec) => [spec.email, randomBytes(18).toString('base64url')]),
    );
    const passwordHashes = new Map<string, string>();
    for (const [email, password] of passwords) {
      passwordHashes.set(email, await passwordHasher.hash(password));
    }

    await dataSource.transaction(async (manager) => {
      const tableRows: { table_name: string }[] = await manager.query(
        `SELECT table_name
         FROM information_schema.tables
         WHERE table_schema = 'public' AND table_type = 'BASE TABLE'`,
      );
      const existingTables = new Set(tableRows.map((row) => row.table_name));
      const missingTables = applicationTables.filter((table) => !existingTables.has(table));
      if (missingTables.length > 0) {
        throw new Error(`Cannot reset; required application tables are missing: ${missingTables.join(', ')}`);
      }

      await manager.query(
        `TRUNCATE TABLE ${applicationTables.map((table) => `"${table}"`).join(', ')} RESTART IDENTITY`,
      );
      await seedData(manager, passwordHashes);
    });

    console.log(`Seed completed for local database "${process.env.DB_DATABASE}".`);
    console.table(
      accounts.map((spec) => ({
        User: spec.membershipRole ?? (spec.systemRole === UserSystemRole.SYSTEM ? 'ADMIN' : 'USER'),
        Email: spec.email,
        Password: passwords.get(spec.email),
        Organisation: spec.organizations.join(', '),
      })),
    );
  } finally {
    await app.close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
