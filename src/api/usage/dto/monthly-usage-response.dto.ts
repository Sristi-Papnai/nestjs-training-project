import { ApiProperty } from '@nestjs/swagger';

export class MonthlyUsageItemDto {
  @ApiProperty({
    description: 'Month in YYYY-MM format',
    example: '2025-11',
  })
  month!: string;

  @ApiProperty({
    description: 'API call count',
    example: 100000,
  })
  apiCount!: number;

  @ApiProperty({
    description: 'Event count',
    example: 50000,
  })
  eventCount!: number;

  @ApiProperty({
    description: 'Webhook deliveries count',
    example: 100,
  })
  webhookDeliveries!: number;

  @ApiProperty({
    description: 'Whether soft limit has been triggered',
    example: true,
  })
  softLimitTriggered!: boolean;

  @ApiProperty({
    description: 'Whether hard limit has been triggered',
    example: false,
  })
  hardLimitTriggered!: boolean;
}

export class MonthlyUsageResponseDto {
  @ApiProperty({
    description: 'Array of monthly usage items',
    type: [MonthlyUsageItemDto],
  })
  items!: MonthlyUsageItemDto[];
}
