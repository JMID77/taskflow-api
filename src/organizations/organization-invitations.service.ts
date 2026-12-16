import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { InjectRepository } from '@nestjs/typeorm';
import { createHash, randomBytes } from 'node:crypto';
import { DataSource, IsNull, MoreThan, Repository } from 'typeorm';
import { MailService } from '../core/mail/mail-service';
import { OrganizationContextService, OrganizationScope } from './organization-context.service';
import { AcceptOrganizationInvitationDto } from './dto/accept-organization-invitation.dto';
import { CreateOrganizationInvitationDto } from './dto/create-organization-invitation.dto';
import { CreateProjectInvitationDto } from './dto/create-project-invitation.dto';
import { OrganizationInvitation } from './entities/organization-invitation.entity';
import { OrganizationMembership, OrganizationRole } from './entities/organization-membership.entity';
import { Organization } from './entities/organization.entity';
import { ProjectMember } from '../projects/entities/project-member.entity';
import { Project } from '../projects/entities/project.entity';
import { User, UserRole, UserSystemRole } from '../users/entities/user.entity';

const INVITATION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const normalizeEmail = (email: string) => email.trim().normalize('NFC').toLowerCase();

@Injectable()
export class OrganizationInvitationsService {
  private readonly logger = new Logger(OrganizationInvitationsService.name);

  constructor(
    @InjectRepository(OrganizationInvitation)
    private readonly invitationRepo: Repository<OrganizationInvitation>,
    @InjectRepository(Organization)
    private readonly organizationRepo: Repository<Organization>,
    @InjectRepository(OrganizationMembership)
    private readonly membershipRepo: Repository<OrganizationMembership>,
    @InjectRepository(Project)
    private readonly projectRepo: Repository<Project>,
    @InjectRepository(ProjectMember)
    private readonly projectMemberRepo: Repository<ProjectMember>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly organizationContext: OrganizationContextService,
    private readonly passwordHasher: PasswordHasher,
    private readonly mailService: MailService,
    private readonly dataSource: DataSource,
  ) {}

  async inviteOrganizationMember(
    actor: User,
    dto: CreateOrganizationInvitationDto,
    organizationId?: string,
  ) {
    const scope = await this.organizationContext.resolve(actor, organizationId);
    this.assertCanInviteOrganizationMember(scope, dto.role);

    const email = normalizeEmail(dto.email);
    const target = await this.userRepo.findOneBy({ email });
    if (
      target &&
      (await this.membershipRepo.existsBy({
        organization: { id: scope.organization.id },
        user: { id: target.id },
      }))
    ) {
      throw new ConflictException('This email already belongs to the organization.');
    }

    const invitation = await this.saveInvitation({
      email,
      organization: scope.organization,
      project: null,
      role: dto.role,
      invitedBy: actor,
    });

    try {
      await this.mailService.sendOrganizationInvitationEmail(
        email,
        invitation.token,
        scope.organization.name,
        dto.role,
      );
    } catch (error) {
      await this.invitationRepo.update(invitation.id, { revokedAt: new Date() });
      this.logger.error(
        `Failed to send organization invitation ${invitation.id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }

    return {
      email,
      role: dto.role,
      expiresAt: invitation.expiresAt,
    };
  }

  async inviteProjectMember(
    actor: User,
    projectId: number,
    dto: CreateProjectInvitationDto,
    organizationId?: string,
  ) {
    const scope = await this.organizationContext.resolve(actor, organizationId);
    this.assertCanInviteProjectMember(scope);

    const project = await this.projectRepo.findOne({
      where: { id: projectId, organization: { id: scope.organization.id } },
      relations: { organization: true, manager: true },
    });
    if (
      !project ||
      (scope.role === OrganizationRole.MANAGER &&
        Number(project.manager.id) !== Number(actor.id))
    ) {
      throw new NotFoundException(`Project id ${projectId} not found.`);
    }

    const email = normalizeEmail(dto.email);
    const membership = await this.membershipRepo.findOne({
      where: {
        organization: { id: scope.organization.id },
        user: { email },
      },
      relations: { user: true },
    });
    if (!membership || membership.role !== OrganizationRole.MEMBER) {
      throw new NotFoundException('An organization member with this email was not found.');
    }
    if (
      await this.projectMemberRepo.existsBy({
        project: { id: project.id },
        user: { id: membership.user.id },
      })
    ) {
      throw new ConflictException('This user is already a member of the project.');
    }

    const invitation = await this.saveInvitation({
      email,
      organization: scope.organization,
      project,
      role: null,
      invitedBy: actor,
    });

    try {
      await this.mailService.sendProjectInvitationEmail(
        email,
        invitation.token,
        scope.organization.name,
        project.name,
      );
    } catch (error) {
      await this.invitationRepo.update(invitation.id, { revokedAt: new Date() });
      this.logger.error(
        `Failed to send project invitation ${invitation.id}`,
        error instanceof Error ? error.stack : String(error),
      );
      throw error;
    }

    return {
      email,
      projectId: String(project.id),
      expiresAt: invitation.expiresAt,
    };
  }

  async accept(dto: AcceptOrganizationInvitationDto) {
    const tokenHash = this.hashToken(dto.token);

    return this.dataSource.transaction(async (manager) => {
      const invitations = manager.getRepository(OrganizationInvitation);
      const invitation = await invitations.findOne({
        where: { tokenHash },
        relations: { organization: true, project: true },
      });
      if (!invitation) throw new BadRequestException('Invitation is invalid or expired.');

      const acceptedAt = new Date();
      const consumed = await invitations.update(
        {
          id: invitation.id,
          acceptedAt: IsNull(),
          revokedAt: IsNull(),
          expiresAt: MoreThan(acceptedAt),
        },
        { acceptedAt },
      );
      if (consumed.affected !== 1) {
        throw new BadRequestException('Invitation is invalid or expired.');
      }

      const users = manager.getRepository(User);
      let user = await users.findOne({
        where: { email: invitation.email },
        select: { id: true, email: true, displayName: true, emailVerified: true, passwordHash: true },
      });
      if (!user) {
        if (!dto.password) {
          throw new BadRequestException('A password is required to create your account.');
        }
        user = users.create({
          email: invitation.email,
          passwordHash: await this.passwordHasher.hash(dto.password),
          displayName: dto.displayName?.trim() || null,
          role: UserRole.MEMBER,
          systemRole: UserSystemRole.USER,
          emailVerified: true,
          emailVerifiedAt: acceptedAt,
        });
        user = await users.save(user);
      } else {
        if (!user.passwordHash) {
          if (!dto.password) {
            throw new BadRequestException('A password is required to activate your account.');
          }
          user.passwordHash = await this.passwordHasher.hash(dto.password);
        }
        if (!user.emailVerified) {
          user.emailVerified = true;
          user.emailVerifiedAt = acceptedAt;
        }
        user = await users.save(user);
      }

      if (invitation.project) {
        await this.acceptProjectInvitation(manager.getRepository(OrganizationMembership), manager.getRepository(ProjectMember), invitation, user);
      } else {
        if (!invitation.role) {
          throw new BadRequestException('Invitation role is missing.');
        }
        const memberships = manager.getRepository(OrganizationMembership);
        if (
          await memberships.existsBy({
            organization: { id: invitation.organization.id },
            user: { id: user.id },
          })
        ) {
          throw new ConflictException('This account already belongs to the organization.');
        }
        await memberships.save(
          memberships.create({
            organization: invitation.organization,
            user,
            role: invitation.role,
          }),
        );
      }

      return {
        email: user.email,
        organizationId: String(invitation.organization.id),
        role: invitation.project ? OrganizationRole.MEMBER : invitation.role,
        projectId: invitation.project ? String(invitation.project.id) : null,
      };
    });
  }

  private async acceptProjectInvitation(
    memberships: Repository<OrganizationMembership>,
    projectMembers: Repository<ProjectMember>,
    invitation: OrganizationInvitation,
    user: User,
  ): Promise<void> {
    const membership = await memberships.findOneBy({
      organization: { id: invitation.organization.id },
      user: { id: user.id },
    });
    if (!membership || membership.role !== OrganizationRole.MEMBER) {
      throw new ForbiddenException('You must be an organization member to accept this project invitation.');
    }
    if (
      await projectMembers.existsBy({
        project: { id: invitation.project!.id },
        user: { id: user.id },
      })
    ) {
      throw new ConflictException('This account already belongs to the project.');
    }
    await projectMembers.save(
      projectMembers.create({ project: invitation.project!, user }),
    );
  }

  private async saveInvitation(
    fields: Pick<
      OrganizationInvitation,
      'email' | 'organization' | 'project' | 'role' | 'invitedBy'
    >,
  ): Promise<{ id: number; expiresAt: Date; token: string }> {
    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + INVITATION_TTL_MS);
    const saved = await this.dataSource.transaction(async (manager) => {
      const invitations = manager.getRepository(OrganizationInvitation);
      const query = invitations
        .createQueryBuilder()
        .update(OrganizationInvitation)
        .set({ revokedAt: new Date() })
        .where('"organization_id" = :organizationId', {
          organizationId: fields.organization.id,
        })
        .andWhere('"email" = :email', { email: fields.email })
        .andWhere('"accepted_at" IS NULL')
        .andWhere('"revoked_at" IS NULL');

      if (fields.project) {
        query.andWhere('"project_id" = :projectId', { projectId: fields.project.id });
      } else {
        query.andWhere('"project_id" IS NULL');
      }
      await query.execute();

      return invitations.save(
        invitations.create({
          ...fields,
          tokenHash: this.hashToken(token),
          expiresAt,
          acceptedAt: null,
          revokedAt: null,
        }),
      );
    });

    return { id: saved.id, expiresAt, token };
  }

  private assertCanInviteOrganizationMember(
    scope: OrganizationScope,
    role: OrganizationRole.MANAGER | OrganizationRole.MEMBER,
  ): void {
    if (
      scope.role === OrganizationRole.MANAGER &&
      role !== OrganizationRole.MEMBER
    ) {
      throw new ForbiddenException('Managers can only invite organization members.');
    }
    if (
      scope.role !== OrganizationRole.OWNER &&
      scope.role !== OrganizationRole.MANAGER &&
      scope.role !== 'SYSTEM'
    ) {
      throw new ForbiddenException('Only an OWNER or MANAGER can invite organization members.');
    }
  }

  private assertCanInviteProjectMember(scope: OrganizationScope): void {
    if (
      scope.role !== OrganizationRole.OWNER &&
      scope.role !== OrganizationRole.MANAGER &&
      scope.role !== 'SYSTEM'
    ) {
      throw new ForbiddenException('Only an OWNER or MANAGER can invite project members.');
    }
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
