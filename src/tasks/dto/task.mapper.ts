import { ProjectMapper } from "../../projects/dto/project.mapper";
import { UserMapper } from "../../users/dto/user.mapper";
import { Task } from "../entities/task.entity";
import { CreateTaskDto } from "./create-task.dto";
import { ResponseTaskDto } from "./response-task.dto";


export class TaskMapper {
     static toEntity(dto: CreateTaskDto): Task {
        const entity: Task = new Task();

        if (!dto) return entity;
        
        entity.title = dto.title;
        entity.description = dto.description;
        entity.status = dto.status;
        entity.dueDate = dto.dueDate;
        entity.ownerId = dto.ownerId;
        entity.projectId = dto.projectId;
        
        return entity;
    }

     static toResponse(entity: Task): ResponseTaskDto {
        const dto: ResponseTaskDto = new ResponseTaskDto();
        
        if (!entity) return dto;

        dto.id = entity.id;
        dto.title = entity.title;
        dto.description = entity.description;
        dto.status = entity.status;
        dto.dueDate = entity.dueDate;
        dto.owner = UserMapper.toResponse(entity.owner);
        dto.project = ProjectMapper.toResponse(entity.project);
        dto.project.manager = UserMapper.toResponse(entity.project.manager);
        return dto;
    }

    static toResponses(entities: Task[]): ResponseTaskDto[] {
        const tasks: ResponseTaskDto[] = [];

        if (!entities) {return tasks;}

        return entities.map(entity => this.toResponse(entity));
    }
}