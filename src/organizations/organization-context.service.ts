import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserSystemRole } from '../users/entities/user.entity';
import { OrganizationMembership, OrganizationRole } from './entities/organization-membership.entity';
import { Organization } from './entities/organization.entity';

export interface OrganizationScope {
  organization: Organization;
  role: OrganizationRole | 'SYSTEM';
}

@Injectable()
export class OrganizationContextService {
  constructor(
    @InjectRepository(Organization) private readonly organizationRepo: Repository<Organization>,
    @InjectRepository(OrganizationMembership)
    private readonly membershipRepo: Repository<OrganizationMembership>,
  ) {}

  async resolve(user: User, requestedOrganizationId?: string): Promise<OrganizationScope> {
    const organizationId = this.parseOrganizationId(requestedOrganizationId);

    if (user.systemRole === UserSystemRole.SYSTEM) {
      if (organizationId === undefined) {
        throw new BadRequestException('The x-organization-id header is required.');
      }

      const organization = await this.organizationRepo.findOneBy({ id: organizationId });
      if (!organization) throw new NotFoundException('Organization not found.');
      return { organization, role: 'SYSTEM' };
    }

    if (organizationId !== undefined) {
      const membership = await this.findMembership(user.id, organizationId);
      if (!membership) throw new NotFoundException('Organization not found.');
      return { organization: membership.organization, role: membership.role };
    }

    const memberships = await this.membershipRepo.find({
      where: { user: { id: user.id } },
      relations: { organization: true },
      order: { id: 'ASC' },
    });

    if (memberships.length === 0) {
      throw new ForbiddenException('An organization membership is required.');
    }
    if (memberships.length > 1) {
      throw new BadRequestException('The x-organization-id header is required for multiple organizations.');
    }

    return {
      organization: memberships[0].organization,
      role: memberships[0].role,
    };
  }

  findMembership(userId: number, organizationId: number): Promise<OrganizationMembership | null> {
    return this.membershipRepo.findOne({
      where: { user: { id: userId }, organization: { id: organizationId } },
      relations: { organization: true },
    });
  }

  private parseOrganizationId(value?: string): number | undefined {
    if (value === undefined) return undefined;
    if (!/^[1-9]\d*$/.test(value)) {
      throw new BadRequestException('The x-organization-id header must be a positive integer.');
    }

    const id = Number(value);
    if (!Number.isSafeInteger(id)) {
      throw new BadRequestException('The x-organization-id header must be a safe integer.');
    }
    return id;
  }
}
