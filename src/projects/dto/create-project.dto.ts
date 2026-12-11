import { Expose } from "class-transformer";
import { IsNotEmpty, IsNumber, IsString, Length } from "class-validator";

export class CreateProjectDto {
    @IsString()
    @IsNotEmpty({message: 'The name is mandatory.'})
    @Length(5, 250, {message: `The name must be between 5 and 250 characters.`})
    name: string;

    @Expose({name: "manager_id"})
    @IsNumber()
    managerId: number;
}
