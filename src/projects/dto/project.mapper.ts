import { UserMapper } from "../../users/dto/user.mapper";
import { User } from "../../users/entities/user.entity";
import { Project } from "../entities/project.entity";
import { ProjectsModule } from "../projects.module";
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
        dto.manager = UserMapper.toResponse(entity.manager);

        return dto;
    }

    static toResponses(entities: Project[]): ResponseProjectDto[] {
        const projects: ResponseProjectDto[] = [];

        if (!entities) return projects;

        return entities.map((e) => this.toResponse(e));
    }
}