import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MailModule } from '../core/mail/mail-module';
import { ProjectMember } from '../projects/entities/project-member.entity';
import { Project } from '../projects/entities/project.entity';
import { User } from '../users/entities/user.entity';
import { OrganizationInvitationsController } from './organization-invitations.controller';
import { OrganizationInvitationsService } from './organization-invitations.service';
import { OrganizationInvitation } from './entities/organization-invitation.entity';
import { OrganizationMembership } from './entities/organization-membership.entity';
import { Organization } from './entities/organization.entity';
import { OrganizationContextService } from './organization-context.service';
import { OrganizationsController } from './organizations.controller';
import { OrganizationsService } from './organizations.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Organization,
      OrganizationMembership,
      OrganizationInvitation,
      Project,
      ProjectMember,
      User,
    ]),
    MailModule,
  ],
  controllers: [OrganizationsController, OrganizationInvitationsController],
  providers: [OrganizationContextService, OrganizationsService, OrganizationInvitationsService],
  exports: [OrganizationContextService],
})
export class OrganizationsModule {}
