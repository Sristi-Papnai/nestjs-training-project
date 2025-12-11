import { ApiProperty } from '@nestjs/swagger';

export class ApiKeyResponseDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id!: string;

  @ApiProperty({ example: 'Production API Key' })
  name!: string;

  @ApiProperty({ example: 'ab12cd' })
  prefix!: string;

  @ApiProperty({
    example: 'ab12cd_sk_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx',
    description: 'Full secret (only shown once on creation)',
    required: false,
  })
  secret?: string;

  @ApiProperty({ example: true })
  active!: boolean;

  @ApiProperty({ example: '2025-12-09T10:00:00Z', required: false })
  lastUsedAt?: Date;

  @ApiProperty({ example: '2025-12-09T10:00:00Z', required: false })
  createdAt?: Date;
}
