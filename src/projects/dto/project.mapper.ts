import { UserMapper } from "../../users/dto/user.mapper";
import { User } from "../../users/entities/user.entity";
import { Project } from "../entities/project.entity";
import { CreateProjectDto } from "./create-project.dto";
import { ResponseProjectDto } from "./response-project";

export class ProjectMapper {
    static toEntity(dto: CreateProjectDto): Project {
        const entity: Project = new Project();

        if (!dto) return entity;

        entity.name = dto.name;
        if (dto.managerId) entity.manager = { id: dto.managerId } as User;

        return entity;
    }

    static toResponse(entity: Project): ResponseProjectDto {
        const dto: ResponseProjectDto = new ResponseProjectDto();

        if (!entity) return dto;

        dto.id = entity.id;
        dto.name = entity.name;
        dto.organizationId = String(entity.organization?.id ?? entity.organizationId);
        const managerMembership = entity.manager?.organizationMemberships?.find(
            (membership) => Number(membership.organization?.id) === Number(entity.organization?.id),
        );
        dto.manager = UserMapper.toResponse(entity.manager, managerMembership?.role);
        dto.members = (entity.members ?? [])
            .map(({ user }) => {
                const membership = user.organizationMemberships?.find(
                    (item) => Number(item.organization?.id) === Number(entity.organization?.id),
                );
                return UserMapper.toResponse(user, membership?.role);
            })
            .sort((left, right) => left.email.localeCompare(right.email));

        return dto;
    }

    static toResponses(entities: Project[]): ResponseProjectDto[] {
        const projects: ResponseProjectDto[] = [];

        if (!entities) return projects;

        return entities.map((e) => this.toResponse(e));
    }
}