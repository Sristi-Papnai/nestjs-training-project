import { ApiProperty } from '@nestjs/swagger';
import { InvoiceLineItemDto } from './invoice-line-item.dto';

export class InvoiceResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id!: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  tenantId!: string;

  @ApiProperty({ example: '2025-11' })
  periodMonthYear!: string;

  @ApiProperty({ example: 'FINALIZED', enum: ['DRAFT', 'FINALIZED', 'CLOSED'] })
  status!: string;

  @ApiProperty({ example: 0 })
  subtotalMinor!: number;

  @ApiProperty({ example: 3000 })
  overageMinor!: number;

  @ApiProperty({ example: 3000 })
  totalMinor!: number;

  @ApiProperty({ type: [InvoiceLineItemDto] })
  lineItems!: InvoiceLineItemDto[];
}
