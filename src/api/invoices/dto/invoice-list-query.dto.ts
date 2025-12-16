import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsInt, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class InvoiceListQueryDto {
  @ApiProperty({ description: 'Page number', example: 1, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiProperty({ description: 'Page size', example: 10, required: false })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  size?: number;

  @ApiProperty({
    description: 'Invoice status filter',
    example: 'FINALIZED',
    enum: ['DRAFT', 'FINALIZED', 'CLOSED'],
    required: false,
  })
  @IsOptional()
  @IsString()
  status?: string;

  @ApiProperty({
    description: 'Month and year filter (YYYY-MM format)',
    example: '2025-11',
    required: false,
  })
  @IsOptional()
  @IsString()
  monthYear?: string;
}
