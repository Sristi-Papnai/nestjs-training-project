import { ApiProperty } from '@nestjs/swagger';

export class InvoiceLineItemDto {
  @ApiProperty({ example: 'Overage usage for 2025-11 (3000 units)' })
  description!: string;

  @ApiProperty({ example: 3000 })
  quantity!: number;

  @ApiProperty({ example: 1 })
  unitPriceMinor!: number;

  @ApiProperty({ example: 3000 })
  amountMinor!: number;
}
