import { Expose, Transform } from "class-transformer";
import { TaskStatus } from "../entities/task.entity";
import { ResponseUserDto } from "../../users/dto/response-user.dto";
import { ResponseProjectDto } from "../../projects/dto/response-project";
import { ApiProperty } from '@nestjs/swagger';


export class ResponseTaskDto {
    @ApiProperty({ type: String, example: '42' })
    id: number;

    @ApiProperty({ example: 'Review API documentation' })
    title: string;

    @ApiProperty({ nullable: true, example: 'Check the endpoint descriptions.' })
    description: string | null;

    @ApiProperty({ enum: TaskStatus, enumName: 'TaskStatus', example: TaskStatus.TODO })
    status: TaskStatus;
    
    @ApiProperty({ name: 'due_date', type: String, format: 'date-time', nullable: true, example: '2026-12-31T12:00:00.000Z' })
    @Expose({name: 'due_date'})
    @Transform(({ value }) => value?.toISOString() ?? null, { toPlainOnly: true }) // Garantit un format ISO propre
    dueDate: Date | null;
    
    @ApiProperty({ type: () => ResponseUserDto, nullable: true })
    owner: ResponseUserDto | null;

    @ApiProperty({ type: () => ResponseProjectDto, nullable: true })
    project: ResponseProjectDto | null;
}