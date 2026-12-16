import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Repository } from 'typeorm';
import { User, UserSystemRole } from '../users/entities/user.entity';
import { OrganizationMembership, OrganizationRole } from './entities/organization-membership.entity';
import { Organization } from './entities/organization.entity';
import { OrganizationContextService } from './organization-context.service';

describe('OrganizationContextService', () => {
  const organization = { id: 12, name: 'Acme' } as Organization;
  const organizationRepo = {
    findOneBy: jest.fn(),
  } as unknown as Repository<Organization>;
  const membershipRepo = {
    find: jest.fn(),
    findOne: jest.fn(),
  } as unknown as Repository<OrganizationMembership>;
  const service = new OrganizationContextService(organizationRepo, membershipRepo);

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('resolves the only organization when no context header is supplied', async () => {
    jest.spyOn(membershipRepo, 'find').mockResolvedValue([
      { organization, role: OrganizationRole.MANAGER } as OrganizationMembership,
    ]);

    await expect(service.resolve({ id: 4 } as User)).resolves.toEqual({
      organization,
      role: OrganizationRole.MANAGER,
    });
  });

  it('requires an organization header when the account belongs to several organizations', async () => {
    jest.spyOn(membershipRepo, 'find').mockResolvedValue([
      { organization, role: OrganizationRole.OWNER } as OrganizationMembership,
      { organization: { id: 13 } as Organization, role: OrganizationRole.MEMBER } as OrganizationMembership,
    ]);

    await expect(service.resolve({ id: 4 } as User)).rejects.toBeInstanceOf(BadRequestException);
  });

  it('does not resolve an organization the account does not belong to', async () => {
    jest.spyOn(membershipRepo, 'findOne').mockResolvedValue(null);

    await expect(service.resolve({ id: 4 } as User, '13')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('requires a selected organization for SYSTEM accounts', async () => {
    await expect(
      service.resolve({ id: 1, systemRole: UserSystemRole.SYSTEM } as User),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects accounts without an organization membership', async () => {
    jest.spyOn(membershipRepo, 'find').mockResolvedValue([]);

    await expect(service.resolve({ id: 4 } as User)).rejects.toBeInstanceOf(ForbiddenException);
  });
});
