import { IsDate, IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Length } from "class-validator";
import { Task, TaskStatus } from "../entities/task.entity";
import { Expose, Type } from "class-transformer";

export class CreateTaskDto {
    @IsString()
    @IsNotEmpty({message: `The title is mandatory.`})
    @Length(5, 200, {message: `The title must be between 5 and 200 characters.`})
    title: string;

    @IsOptional()
    @IsString()
    description: string;

    @IsNotEmpty({message: `The status is mandatory.`})
    @IsEnum(TaskStatus, {message : `The status must be one of these values : "TODO", "IN_PROGRESS", "DONE".`})
    status: TaskStatus;

    @Expose({name: "due_date"})
    @IsNotEmpty({message: `The due date is mandatory.`})
    @Type(() => Date)
    @IsDate({message: `The due date must be valid and respect the ISO format (Example: 'YYYY-MM-DD').`})
    dueDate: Date;

    @Expose({name: "project_id"})
    @IsNumber()
    projectId: number;

    @Expose({name: "owner_id"})
    @IsNumber()
    ownerId: number;
}

