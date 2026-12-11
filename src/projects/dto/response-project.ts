import { ResponseUserDto } from "../../users/dto/response-user.dto";

export class ResponseProjectDto {
    id: number;
    name: string;
    manager: ResponseUserDto | null;
}