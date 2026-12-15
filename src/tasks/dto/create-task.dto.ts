import { IsDate, IsEnum, IsInt, IsNotEmpty, IsOptional, IsPositive, IsString, Length, Min } from "class-validator";
import { TaskStatus } from "../entities/task.entity";
import { Expose, Type } from "class-transformer";
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateTaskDto {
    @ApiProperty({ minLength: 5, maxLength: 200, example: 'Review API documentation' })
    @IsString()
    @IsNotEmpty({message: `The title is mandatory.`})
    @Length(5, 200, {message: `The title must be between 5 and 200 characters.`})
    title: string;

    @ApiPropertyOptional({ example: 'Check the endpoint descriptions and examples.' })
    @IsOptional()
    @IsString()
    description?: string;

    @ApiPropertyOptional({ enum: TaskStatus, enumName: 'TaskStatus', example: TaskStatus.TODO })
    @IsOptional()
    @IsEnum(TaskStatus, {message : `The status must be one of these values : "TODO", "IN_PROGRESS", "DONE".`})
    status?: TaskStatus;

    @ApiPropertyOptional({ name: 'due_date', type: String, format: 'date-time', nullable: true, example: '2026-12-31T12:00:00.000Z' })
    @IsOptional()
    @Expose({name: "due_date"})
    @Type(() => Date)
    @IsDate({message: `The due date must be valid and respect the ISO format (Example: 'YYYY-MM-DD').`})
    dueDate?: Date;

    @ApiProperty({ name: 'project_id', type: Number, minimum: 1, example: 12 })
    @Expose({name: "project_id"})
    @IsInt()
    @Type(() => Number)
    @Min(1)
    projectId: number;

    @ApiProperty({ name: 'owner_id', type: Number, minimum: 1, example: 42 })
    @Expose({name: "owner_id"})
    @IsInt()
    @Type(() => Number)
    @IsPositive()
    @Min(1)
    ownerId: number;
}

