import { ConflictException } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthorizationService } from '@nestjs/authorization';
import { PasswordHasher } from '@nestjs/authentication';
import { User, UserRole } from './entities/user.entity';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;
  let module: TestingModule;

  const userRepository = {
    existsBy: jest.fn(),
    create: jest.fn((entity: User) => entity),
    save: jest.fn(async (entity: User) => Object.assign(entity, { id: 42 })),
  };
  const passwordHasher = {
    hash: jest.fn(),
  };
  const authorizationService = {
    can: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    module = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: getRepositoryToken(User), useValue: userRepository },
        { provide: PasswordHasher, useValue: passwordHasher },
        { provide: AuthorizationService, useValue: authorizationService },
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

    const result = await service.create({
      email: 'member@example.com',
      passwordHash: 'plain-password',
      role: UserRole.MEMBER,
    });

    expect(passwordHasher.hash).toHaveBeenCalledWith('plain-password');
    expect(userRepository.create).toHaveBeenCalledWith(expect.objectContaining({
      email: 'member@example.com',
      passwordHash: 'hashed-password',
      role: UserRole.MEMBER,
    }));
    expect(userRepository.save).toHaveBeenCalledWith(expect.objectContaining({
      emailVerified: true,
      emailVerifiedAt: expect.any(Date),
    }));
    expect(result).toEqual({
      id: 42,
      email: 'member@example.com',
      displayName: '',
      role: UserRole.MEMBER,
    });
  });

  it('rejects duplicate email addresses before hashing or saving', async () => {
    userRepository.existsBy.mockResolvedValue(true);

    await expect(service.create({
      email: 'member@example.com',
      passwordHash: 'plain-password',
      role: UserRole.MEMBER,
    })).rejects.toBeInstanceOf(ConflictException);

    expect(passwordHasher.hash).not.toHaveBeenCalled();
    expect(userRepository.save).not.toHaveBeenCalled();
  });
});
