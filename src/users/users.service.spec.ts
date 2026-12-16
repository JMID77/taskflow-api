import { ConflictException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { PasswordHasher } from '@nestjs/authentication';
import { DataSource } from 'typeorm';
import { OrganizationContextService } from '../organizations/organization-context.service';
import { OrganizationMembership, OrganizationRole } from '../organizations/entities/organization-membership.entity';
import { Project } from '../projects/entities/project.entity';
import { Task } from '../tasks/entities/task.entity';
import { User, UserRole } from './entities/user.entity';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  let module: TestingModule;

  const userRepository = {
    existsBy: jest.fn(),
    save: jest.fn(async (entity: User) => Object.assign(entity, { id: 42 })),
  };
  const membershipRepository = {
    create: jest.fn((entity: Partial<OrganizationMembership>) => entity),
    save: jest.fn(async (entity: Partial<OrganizationMembership>) => entity),
  };
  const passwordHasher = {
    hash: jest.fn(),
  };
  const organizationContext = {
    resolve: jest.fn().mockResolvedValue({
      organization: { id: 1, name: 'Test organization' },
      role: OrganizationRole.OWNER,
    }),
  };
  const transactionManager = {
    getRepository: jest.fn((entity: typeof User | typeof OrganizationMembership) =>
      entity === User ? userRepository : membershipRepository,
    ),
  };
  const dataSource = {
    transaction: jest.fn((callback: (manager: typeof transactionManager) => Promise<unknown>) =>
      callback(transactionManager),
    ),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    module = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: userRepository },
        { provide: getRepositoryToken(OrganizationMembership), useValue: membershipRepository },
        { provide: getRepositoryToken(Project), useValue: {} },
        { provide: getRepositoryToken(Task), useValue: {} },
        { provide: PasswordHasher, useValue: passwordHasher },
        { provide: OrganizationContextService, useValue: organizationContext },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();
    service = module.get(UsersService);
  });

  afterEach(async () => {
    await module.close();
  });

  it('hashes a new user password before saving and returns the safe response DTO', async () => {
    userRepository.existsBy.mockResolvedValue(false);
    passwordHasher.hash.mockResolvedValue('hashed-password');

    const result = await service.create({ id: 1 } as User, {
      email: 'member@example.com',
      passwordHash: 'plain-password',
      role: UserRole.MEMBER,
    });

    expect(passwordHasher.hash).toHaveBeenCalledWith('plain-password');
    expect(userRepository.save).toHaveBeenCalledWith(expect.objectContaining({
        email: 'member@example.com',
        passwordHash: 'hashed-password',
        role: UserRole.MEMBER,
    }));
    expect(userRepository.save).toHaveBeenCalledWith(expect.objectContaining({
      emailVerified: true,
      emailVerifiedAt: expect.any(Date),
    }));
    expect(membershipRepository.save).toHaveBeenCalledWith(expect.objectContaining({
      role: OrganizationRole.MEMBER,
    }));
    expect(result).toEqual({
      id: 42,
      email: 'member@example.com',
      displayName: '',
      role: OrganizationRole.MEMBER,
    });
  });

  it('rejects duplicate email addresses before hashing or saving', async () => {
    userRepository.existsBy.mockResolvedValue(true);

    await expect(service.create({ id: 1 } as User, {
      email: 'member@example.com',
      passwordHash: 'plain-password',
      role: UserRole.MEMBER,
    })).rejects.toBeInstanceOf(ConflictException);

    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(userRepository.save).not.toHaveBeenCalled();
  });
});
