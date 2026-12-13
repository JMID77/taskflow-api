import { Expose, Type } from "class-transformer";
import { IsInt, IsNotEmpty, IsOptional, IsPositive, IsString, Length, Min } from "class-validator";

export class CreateProjectDto {
    @IsString()
    @IsNotEmpty({message: 'The name is mandatory.'})
    @Length(5, 250, {message: `The name must be between 5 and 250 characters.`})
    name: string;

    @Expose({name: "manager_id"})
    @IsOptional()
    @IsInt()
    @Type(() => Number)
    @IsPositive()
    @Min(1)
    managerId?: number;
}
