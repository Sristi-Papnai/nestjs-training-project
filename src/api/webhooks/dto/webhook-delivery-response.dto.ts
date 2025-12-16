import { ApiProperty } from '@nestjs/swagger';

export class WebhookDeliveryResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id!: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  tenantId!: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440001' })
  endpointId!: string;

  @ApiProperty({
    example: 'invoice.generated',
    enum: ['quota.soft_exceeded', 'quota.hard_exceeded', 'invoice.generated'],
  })
  eventType!: string;

  @ApiProperty({ example: { invoiceId: '123', amount: 3000 } })
  payload!: Record<string, any>;

  @ApiProperty({
    example: 'SUCCESS',
    enum: ['PENDING', 'SUCCESS', 'FAILED'],
  })
  status!: string;

  @ApiProperty({ example: 1 })
  attemptCount!: number;

  @ApiProperty({ example: '2025-11-01T00:00:00.000Z', nullable: true })
  lastAttemptAt!: string | null;

  @ApiProperty({ example: '2025-11-01T00:00:00.000Z' })
  createdAt!: string;
}
