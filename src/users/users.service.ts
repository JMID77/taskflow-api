import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User, UserRole } from './entities/user.entity';
import { UserMapper } from './dto/user.mapper';
import { ResponseUserDto } from './dto/response-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { PasswordHasher } from '@nestjs/authentication';
import { AuthorizationService } from '@nestjs/authorization';
import { UserPolicy } from './policy/user-policy';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly userRepo: Repository<User>,
    private readonly passwordHasher: PasswordHasher,
    private readonly authorizationService: AuthorizationService) { }

  async findAll(user: User): Promise<ResponseUserDto[]> {
    const seesAllRoles = await this.authorizationService.can(UserPolicy, 'viewAnyRole', user);
    const users = await this.userRepo.find({
      where: seesAllRoles ? {} : { role: UserRole.MEMBER },
      order: { email: "ASC" },
    });
    return UserMapper.toResponses(users);
  }

  async findById(user: User, id: number): Promise<ResponseUserDto> {
    const userFound: User = await this.getEntityByIdOrFail(id);
    if (!userFound || !(await this.authorizationService.can(UserPolicy, 'view', user, userFound))) {
      throw new NotFoundException(`User id ${id} not found.`);
    }
    return UserMapper.toResponse(userFound);
  }

  async findForAuthentication(id: number): Promise<User | null> {
    return this.userRepo.findOne({where: {id}});
  }

  async create(dto: CreateUserDto): Promise<ResponseUserDto> {
    if (dto.email) {
      const isEmailTaken: boolean = await this.userRepo.existsBy({ email: dto.email });
      if (isEmailTaken) throw new ConflictException({ message: `The email '${dto.email}' is already used.`, field: "email" });
    }
    dto.passwordHash = await this.passwordHasher.hash(dto.passwordHash);
    const user: User = this.userRepo.create(UserMapper.toEntity(dto));  // Memory entity
    user.emailVerifiedAt = new Date();
    user.emailVerified = true;
    return UserMapper.toResponse(await this.userRepo.save(user));
  }

  async update(id: number, dto: UpdateUserDto): Promise<ResponseUserDto> {
    const user: User = await this.getEntityByIdOrFail(id);

    if (!user) throw new NotFoundException(`User id ${id} not found.`);

    const updateEntity = this.userRepo.merge(user, dto);
    return UserMapper.toResponse(await this.userRepo.save(updateEntity));
  }

  async remove(id: number): Promise<void> {
    await this.userRepo.remove(await this.getEntityByIdOrFail(id));
  }

  private async getEntityByIdOrFail(id: number): Promise<User> {
    return await this.userRepo.findOne({ where: { id } }).then((entity) => {
      if (!entity) throw new NotFoundException(`User id ${id} not found.`);
      return entity;
    });
  }

  async migratePlaintextPasswords(): Promise<void> {
    const users = await this.userRepo
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .getMany();

    for (const u of users) {
      try {
        if (u.passwordHash) {
          const isAlreadyHashed = (u.passwordHash?.startsWith(`$scrypt$ln=`));
          if (!isAlreadyHashed) {
            u.passwordHash = await this.passwordHasher.hash(u.passwordHash);
            u.emailVerifiedAt = new Date();
            u.emailVerified = true;
            await this.userRepo.save(u);
          }
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        console.log(`ERROR >> ${u.id} - ${message}`);
      }
    }
  }
}
