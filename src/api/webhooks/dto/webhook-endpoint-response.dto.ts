import { ApiProperty } from '@nestjs/swagger';

export class WebhookEndpointResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id!: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  tenantId!: string;

  @ApiProperty({ example: 'https://example.com/webhooks' })
  url!: string;

  @ApiProperty({ example: true })
  active!: boolean;

  @ApiProperty({ example: '2025-11-01T00:00:00.000Z' })
  createdAt!: string;
}
