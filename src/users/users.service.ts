import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';
import { UserMapper } from './dto/user.mapper';
import { ResponseUserDto } from './dto/response-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly userRepo: Repository<User>) {}


  async findAll(): Promise<ResponseUserDto[]> {
    return UserMapper.toResponses(await this.userRepo.find({order: {email: "ASC"}}));
  }

  async findById(id: number): Promise<ResponseUserDto> {
    const user: User = await this.getEntityByIdOrFail(id);

    if (!user) throw new NotFoundException(`User id ${id} not found.`);

    return UserMapper.toResponse(user);
  }
  
  async create(dto: CreateUserDto): Promise<ResponseUserDto> {
      if (dto.email) {
        const isEmailTaken: boolean = await this.userRepo.existsBy({email: dto.email});
        if (isEmailTaken) throw new ConflictException({message: `The email '${dto.email}' is already used.`, field: "email"});
      }
      const user: User = this.userRepo.create(UserMapper.toEntity(dto));  // Memory entity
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
}
