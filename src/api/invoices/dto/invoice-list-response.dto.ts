import { ApiProperty } from '@nestjs/swagger';
import { PaginationDetailsDto } from '@common/dto/pagination.dto';

export class InvoiceListItemDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id!: string;

  @ApiProperty({ example: '2025-11' })
  periodMonthYear!: string;

  @ApiProperty({ example: 'FINALIZED', enum: ['DRAFT', 'FINALIZED', 'CLOSED'] })
  status!: string;

  @ApiProperty({ example: 3000 })
  totalMinor!: number;
}

export class InvoiceListResponseDto {
  @ApiProperty({ type: [InvoiceListItemDto] })
  data!: InvoiceListItemDto[];

  @ApiProperty({ type: PaginationDetailsDto })
  pagination!: PaginationDetailsDto;
}
