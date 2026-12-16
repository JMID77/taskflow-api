import { Expose, Type } from "class-transformer";
import { IsInt, IsNotEmpty, IsOptional, IsPositive, IsString, Length, Min } from "class-validator";
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProjectDto {
    @ApiProperty({ minLength: 5, maxLength: 250, example: 'Website redesign' })
    @IsString()
    @IsNotEmpty({message: 'The name is mandatory.'})
    @Length(5, 250, {message: `The name must be between 5 and 250 characters.`})
    name: string;

    @ApiPropertyOptional({ name: 'manager_id', type: Number, minimum: 1, example: 42, description: 'Required for organization owners; managers are assigned as the project manager automatically.' })
    @Expose({name: "manager_id"})
    @IsOptional()
    @IsInt()
    @Type(() => Number)
    @IsPositive()
    @Min(1)
    managerId?: number;
}
