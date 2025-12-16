import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class WebhookDeliveriesQueryDto {
  @ApiProperty({
    description: 'Filter by delivery status',
    example: 'SUCCESS',
    enum: ['PENDING', 'SUCCESS', 'FAILED'],
    required: false,
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiProperty({
    description: 'Filter by event type',
    example: 'invoice.generated',
    enum: ['quota.soft_exceeded', 'quota.hard_exceeded', 'invoice.generated'],
    required: false,
  })
  @IsOptional()
  @IsString()
  eventType?: string;

  @ApiProperty({ description: 'Number of deliveries to return', example: 50, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;
}
