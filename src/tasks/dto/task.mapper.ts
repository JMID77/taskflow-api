import { ProjectMapper } from "../../projects/dto/project.mapper";
import { Project } from "../../projects/entities/project.entity";
import { UserMapper } from "../../users/dto/user.mapper";
import { User } from "../../users/entities/user.entity";
import { Task } from "../entities/task.entity";
import { CreateTaskDto } from "./create-task.dto";
import { ResponseTaskDto } from "./response-task.dto";


export class TaskMapper {
     static toEntity_OBSOLETE(dto: CreateTaskDto): Task {
        const entity: Task = new Task();

        if (!dto) return entity;
        
        entity.title = dto.title;
        entity.description = dto.description ?? null;
        if (dto.status !== undefined) entity.status = dto.status;
        entity.dueDate = dto.dueDate ?? null;
        if (dto.ownerId) entity.owner = {id: dto.ownerId} as User;
        if (dto.projectId) entity.project = {id: dto.projectId} as Project;
        
        return entity;
    }

     static toResponse(entity: Task): ResponseTaskDto {
        const dto: ResponseTaskDto = new ResponseTaskDto();
        
        if (!entity) return dto;

        dto.id = entity.id;
        dto.title = entity.title;
        dto.description = entity.description ?? "";
        dto.status = entity.status;
        dto.dueDate = entity.dueDate!;
        const ownerMembership = entity.owner?.organizationMemberships?.find(
            (membership) => Number(membership.organization?.id) === Number(entity.project?.organization?.id),
        );
        dto.owner = entity.owner
            ? UserMapper.toResponse(entity.owner, ownerMembership?.role)
            : null;
        if (entity.project) {
            dto.project = ProjectMapper.toResponse(entity.project);
            if (entity.project.manager) {
                dto.project.manager = UserMapper.toResponse(entity.project.manager)
            }
        } else {
            dto.project = null;
        }
        return dto;
    }

    static toResponses(entities: Task[]): ResponseTaskDto[] {
        const tasks: ResponseTaskDto[] = [];

        if (!entities) {return tasks;}

        return entities.map(entity => this.toResponse(entity));
    }
}