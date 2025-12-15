import { ApiProperty } from '@nestjs/swagger';

export class DailyUsageItemDto {
  @ApiProperty({
    description: 'Date in YYYY-MM-DD format',
    example: '2025-11-01',
  })
  day!: string;

  @ApiProperty({
    description: 'API call count',
    example: 100,
  })
  apiCount!: number;

  @ApiProperty({
    description: 'Event count',
    example: 0,
  })
  eventCount!: number;

  @ApiProperty({
    description: 'Webhook deliveries count',
    example: 0,
  })
  webhookDeliveries!: number;
}

export class DailyUsageResponseDto {
  @ApiProperty({
    description: 'Array of daily usage items',
    type: [DailyUsageItemDto],
  })
  items!: DailyUsageItemDto[];
}
