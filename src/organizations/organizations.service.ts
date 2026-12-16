import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { User, UserSystemRole } from '../users/entities/user.entity';
import { CreateOrganizationDto } from './dto/create-organization.dto';
import { ResponseOrganizationDto } from './dto/response-organization.dto';
import { OrganizationMembership, OrganizationRole } from './entities/organization-membership.entity';
import { Organization } from './entities/organization.entity';

@Injectable()
export class OrganizationsService {
  constructor(
    @InjectRepository(Organization) private readonly organizationRepo: Repository<Organization>,
    @InjectRepository(OrganizationMembership)
    private readonly membershipRepo: Repository<OrganizationMembership>,
    private readonly dataSource: DataSource,
  ) {}

  async findAll(user: User): Promise<ResponseOrganizationDto[]> {
    if (user.systemRole === UserSystemRole.SYSTEM) {
      const organizations = await this.organizationRepo.find({ order: { name: 'ASC' } });
      return organizations.map((organization) => this.toResponse(organization, 'SYSTEM'));
    }

    const memberships = await this.membershipRepo.find({
      where: { user: { id: user.id } },
      relations: { organization: true },
      order: { organization: { name: 'ASC' } },
    });
    return memberships.map((membership) => this.toResponse(membership.organization, membership.role));
  }

  async create(user: User, dto: CreateOrganizationDto): Promise<ResponseOrganizationDto> {
    const memberships = await this.membershipRepo.find({ where: { user: { id: user.id } } });
    const canCreate =
      user.systemRole === UserSystemRole.SYSTEM ||
      memberships.length === 0 ||
      memberships.some((membership) => membership.role === OrganizationRole.OWNER);

    if (!canCreate) {
      throw new ForbiddenException('Only an OWNER can create another organization.');
    }

    return this.dataSource.transaction(async (manager) => {
      const organization = await manager.getRepository(Organization).save(
        manager.getRepository(Organization).create({ name: dto.name }),
      );
      await manager.getRepository(OrganizationMembership).save(
        manager.getRepository(OrganizationMembership).create({
          organization,
          user,
          role: OrganizationRole.OWNER,
        }),
      );
      return this.toResponse(organization, OrganizationRole.OWNER);
    });
  }

  private toResponse(
    organization: Organization,
    role: OrganizationRole | 'SYSTEM',
  ): ResponseOrganizationDto {
    return { id: String(organization.id), name: organization.name, role };
  }
}
