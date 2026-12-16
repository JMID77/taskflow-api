import { User } from "../entities/user.entity";
import { CreateUserDto } from "./create-user.dto";
import { ResponseUserDto } from "./response-user.dto";
import { OrganizationRole } from "../../organizations/entities/organization-membership.entity";


export class UserMapper {
    static toEntity(dto: CreateUserDto): User {
        const entity: User = new User();

        if (!dto) return entity;

        entity.email = dto.email;
        entity.passwordHash = dto.passwordHash;
        entity.displayName = dto.displayName ?? "";
        entity.role = dto.role;

        return entity;
    }

    static toResponse(entity: User | null, organizationRole?: OrganizationRole): ResponseUserDto {
        const dto: ResponseUserDto = new ResponseUserDto();

        if (!entity) return dto;

        dto.id = entity.id;
        dto.email = entity.email;
        dto.displayName = entity.displayName ?? '';
        dto.role = organizationRole ?? entity.role;

        return dto;
    }

    static toResponses(entities: User[]): ResponseUserDto[] {
        const users: ResponseUserDto[] = [];

        if (!entities) return users;

        return entities.map((e) => this.toResponse(e));
    }
}