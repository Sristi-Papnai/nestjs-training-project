import { ApiProperty } from '@nestjs/swagger';

export class TenantPlanDto {
  @ApiProperty({ example: 'STARTUP' })
  code!: string;

  @ApiProperty({ example: 100000 })
  apiLimit!: number;

  @ApiProperty({ example: 50000 })
  eventLimit!: number;

  @ApiProperty({ example: 5000 })
  webhookLimit!: number;
}

export class TenantCurrentDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id!: string;

  @ApiProperty({ example: 'My Company' })
  name!: string;

  @ApiProperty({ type: TenantPlanDto })
  plan!: TenantPlanDto;
}
