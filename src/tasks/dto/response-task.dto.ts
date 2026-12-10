import { Expose, Transform } from "class-transformer";
import { Task, TaskStatus } from "../entities/task.entity";


export class ResponseTaskDto {
    id: number;
    title: string;
    description: string;
    status: TaskStatus;
    
    @Expose({name: 'due_date'})
    @Transform(({ value }) => value.toISOString(), { toPlainOnly: true }) // Garantit un format ISO propre
    dueDate: Date;
}