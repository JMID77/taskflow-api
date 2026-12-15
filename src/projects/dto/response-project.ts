import { ResponseUserDto } from "../../users/dto/response-user.dto";
import { ApiProperty } from '@nestjs/swagger';

export class ResponseProjectDto {
    @ApiProperty({ type: String, example: '42' })
    id: number;

    @ApiProperty({ example: 'Website redesign' })
    name: string;

    @ApiProperty({ type: () => ResponseUserDto, nullable: true })
    manager: ResponseUserDto | null;
}