import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PasswordHasher } from '@nestjs/authentication';
import { getRepositoryToken } from '@nestjs/typeorm';
import { createHash } from 'node:crypto';
import { DataSource } from 'typeorm';
import { MailService } from '../core/mail/mail-service';
import { ProjectMember } from '../projects/entities/project-member.entity';
import { Project } from '../projects/entities/project.entity';
import { User } from '../users/entities/user.entity';
import { OrganizationContextService } from './organization-context.service';
import { OrganizationInvitation } from './entities/organization-invitation.entity';
import { OrganizationMembership, OrganizationRole } from './entities/organization-membership.entity';
import { Organization } from './entities/organization.entity';
import { OrganizationInvitationsService } from './organization-invitations.service';

describe('OrganizationInvitationsService', () => {
  let service: OrganizationInvitationsService;
  let projectRepo: { findOne: jest.Mock };
  let membershipRepo: { findOne: jest.Mock; findOneBy: jest.Mock };
  let invitationRepo: { findOne: jest.Mock; update: jest.Mock };
  let projectMemberRepo: { existsBy: jest.Mock; create: jest.Mock; save: jest.Mock };
  let userRepo: { findOne: jest.Mock; save: jest.Mock };
  let context: { resolve: jest.Mock };

  beforeEach(async () => {
    projectRepo = { findOne: jest.fn() };
    membershipRepo = { findOne: jest.fn(), findOneBy: jest.fn() };
    invitationRepo = {
      findOne: jest.fn(),
      update: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    projectMemberRepo = {
      existsBy: jest.fn().mockResolvedValue(false),
      create: jest.fn((value) => value),
      save: jest.fn(),
    };
    userRepo = { findOne: jest.fn(), save: jest.fn((user) => user) };
    context = { resolve: jest.fn() };

    const repositories = new Map<Function, object>([
      [OrganizationInvitation, invitationRepo],
      [OrganizationMembership, membershipRepo],
      [ProjectMember, projectMemberRepo],
      [User, userRepo],
    ]);
    const manager = {
      getRepository: (entity: Function) => repositories.get(entity),
    };
    const dataSource = {
      transaction: jest.fn(
        (callback: (transactionManager: typeof manager) => Promise<unknown>) =>
          callback(manager),
      ),
    };

    const moduleRef = await Test.createTestingModule({
      providers: [
        OrganizationInvitationsService,
        { provide: getRepositoryToken(OrganizationInvitation), useValue: invitationRepo },
        { provide: getRepositoryToken(Organization), useValue: {} },
        { provide: getRepositoryToken(OrganizationMembership), useValue: membershipRepo },
        { provide: getRepositoryToken(Project), useValue: projectRepo },
        { provide: getRepositoryToken(ProjectMember), useValue: projectMemberRepo },
        { provide: getRepositoryToken(User), useValue: userRepo },
        { provide: OrganizationContextService, useValue: context },
        { provide: PasswordHasher, useValue: { hash: jest.fn() } },
        {
          provide: MailService,
          useValue: {
            sendOrganizationInvitationEmail: jest.fn(),
            sendProjectInvitationEmail: jest.fn(),
          },
        },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    service = moduleRef.get(OrganizationInvitationsService);
  });

  it('does not let a manager invite an email that is not an organization member', async () => {
    const organization = { id: 12, name: 'Acme' };
    context.resolve.mockResolvedValue({
      organization,
      role: OrganizationRole.MANAGER,
    });
    projectRepo.findOne.mockResolvedValue({
      id: 42,
      name: 'Website',
      organization,
      manager: { id: 7 },
    });
    membershipRepo.findOne.mockResolvedValue(null);

    await expect(
      service.inviteProjectMember(
        { id: 7 } as User,
        42,
        { email: 'new@example.com' },
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(invitationRepo.findOne).not.toHaveBeenCalled();
  });

  it('accepts a project invitation once and links the existing member', async () => {
    const token = 'a'.repeat(64);
    const organization = { id: 12, name: 'Acme' };
    const project = { id: 42, name: 'Website' };
    const user = {
      id: 7,
      email: 'member@example.com',
      passwordHash: '$scrypt$ln=1$existing',
      emailVerified: true,
    };
    invitationRepo.findOne.mockResolvedValue({
      id: 3,
      tokenHash: createHash('sha256').update(token).digest('hex'),
      email: user.email,
      organization,
      project,
      role: null,
    });
    userRepo.findOne.mockResolvedValue(user);
    membershipRepo.findOneBy.mockResolvedValue({
      role: OrganizationRole.MEMBER,
    });

    await expect(service.accept({ token })).resolves.toEqual({
      email: user.email,
      organizationId: '12',
      role: OrganizationRole.MEMBER,
      projectId: '42',
    });
    expect(invitationRepo.update).toHaveBeenCalled();
    expect(projectMemberRepo.save).toHaveBeenCalledWith({
      project,
      user,
    });
  });

  it('rejects an invitation token that has already been consumed', async () => {
    const token = 'b'.repeat(64);
    invitationRepo.findOne.mockResolvedValue({
      id: 3,
      tokenHash: createHash('sha256').update(token).digest('hex'),
      email: 'member@example.com',
      organization: { id: 12 },
      project: { id: 42 },
      role: null,
    });
    invitationRepo.update.mockResolvedValue({ affected: 0 });

    await expect(service.accept({ token })).rejects.toBeInstanceOf(BadRequestException);
    expect(userRepo.findOne).not.toHaveBeenCalled();
  });
});
