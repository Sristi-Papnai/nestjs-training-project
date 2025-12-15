import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsInt, IsISO8601, IsNotEmpty, Min } from 'class-validator';

export enum IngestionType {
  API = 'API',
  EVENT = 'EVENT',
  WEBHOOK = 'WEBHOOK',
}

export class IngestRequestDto {
  @ApiProperty({
    description: 'Type of ingestion',
    enum: IngestionType,
    example: 'API',
  })
  @IsEnum(IngestionType)
  @IsNotEmpty()
  type!: IngestionType;

  @ApiProperty({
    description: 'Count of items',
    example: 1,
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  @IsNotEmpty()
  count!: number;

  @ApiProperty({
    description: 'Timestamp in ISO 8601 format (UTC)',
    example: '2025-11-13T10:00:00Z',
  })
  @IsISO8601({ strict: true })
  @IsNotEmpty()
  timestamp!: string;
}
