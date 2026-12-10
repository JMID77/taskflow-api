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
        return entity;
    }

     static fromEntity(entity: Task): ResponseTaskDto {
        const dto: ResponseTaskDto = new ResponseTaskDto();
        
        if (!entity) return dto;

        dto.id = entity.id;
        dto.title = entity.title;
        dto.description = entity.description;
        dto.status = entity.status;
        dto.dueDate = entity.dueDate;
        return dto;
    }

    static fromEntities(entities: Task[]): ResponseTaskDto[] {
        const tasks: ResponseTaskDto[] = [];

        if (!entities) {return tasks;}

        return entities.map(entity => this.fromEntity(entity));
    }
}