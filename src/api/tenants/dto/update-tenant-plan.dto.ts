import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class UpdateTenantPlanDto {
  @ApiProperty({
    description: 'Plan code to change to',
    example: 'GROWTH',
  })
  @IsString()
  @IsNotEmpty()
  planCode!: string;
}
