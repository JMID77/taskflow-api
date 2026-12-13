import { IsDate, IsEnum, IsInt, IsNotEmpty, IsOptional, IsPositive, IsString, Length, Min } from "class-validator";
import { TaskStatus } from "../entities/task.entity";
import { Expose, Type } from "class-transformer";

export class CreateTaskDto {
    @IsString()
    @IsNotEmpty({message: `The title is mandatory.`})
    @Length(5, 200, {message: `The title must be between 5 and 200 characters.`})
    title: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsEnum(TaskStatus, {message : `The status must be one of these values : "TODO", "IN_PROGRESS", "DONE".`})
    status?: TaskStatus;

    @IsOptional()
    @Expose({name: "due_date"})
    @Type(() => Date)
    @IsDate({message: `The due date must be valid and respect the ISO format (Example: 'YYYY-MM-DD').`})
    dueDate?: Date;

    @Expose({name: "project_id"})
    @IsInt()
    @Type(() => Number)
    @Min(1)
    projectId: number;

    @Expose({name: "owner_id"})
    @IsInt()
    @Type(() => Number)
    @IsPositive()
    @Min(1)
    ownerId: number;
}

