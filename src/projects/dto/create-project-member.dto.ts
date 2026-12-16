import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { IsInt, IsPositive, Min } from 'class-validator';

export class CreateProjectMemberDto {
  @ApiProperty({ name: 'user_id', type: Number, minimum: 1, example: 42 })
  @Expose({ name: 'user_id' })
  @Type(() => Number)
  @IsInt()
  @IsPositive()
  @Min(1)
  userId: number;
}
