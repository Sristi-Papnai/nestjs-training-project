import { ApiProperty } from '@nestjs/swagger';

export class PlanDto {
  @ApiProperty({ example: 'STARTUP' })
  code!: string;

  @ApiProperty({ example: 'Startup Plan' })
  name!: string;

  @ApiProperty({ example: 100000 })
  apiLimit!: number;

  @ApiProperty({ example: 50000 })
  eventLimit!: number;

  @ApiProperty({ example: 5000 })
  webhookLimit!: number;

  @ApiProperty({ example: 10 })
  maxUsers!: number;
}
