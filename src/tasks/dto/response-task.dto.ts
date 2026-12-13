import { Expose, Transform } from "class-transformer";
import { TaskStatus } from "../entities/task.entity";
import { ResponseUserDto } from "../../users/dto/response-user.dto";
import { ResponseProjectDto } from "../../projects/dto/response-project";


export class ResponseTaskDto {
    id: number;
    title: string;
    description: string | null;
    status: TaskStatus;
    
    @Expose({name: 'due_date'})
    @Transform(({ value }) => value?.toISOString() ?? null, { toPlainOnly: true }) // Garantit un format ISO propre
    dueDate: Date | null;
    
    owner: ResponseUserDto | null;
    project: ResponseProjectDto | null;
}