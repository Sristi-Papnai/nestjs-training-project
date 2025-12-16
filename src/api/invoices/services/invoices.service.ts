import { Injectable, NotFoundException } from '@nestjs/common';
import { InvoicesRepository } from '../repositories/invoices.repository';
import { InvoiceResponseDto } from '../dto/invoice-response.dto';
import { InvoiceListQueryDto } from '../dto/invoice-list-query.dto';
import { InvoiceListResponseDto, InvoiceListItemDto } from '../dto/invoice-list-response.dto';
import { plainToInstance } from 'class-transformer';
import { calculateSkipAndTake, getPaginationDetails } from '@common/helpers/pagination.utils';
import { PaginationDetailsDto } from '@common/dto/pagination.dto';

@Injectable()
export class InvoicesService {
  constructor(private readonly invoicesRepository: InvoicesRepository) {}

  async findById(id: string, tenantId: string): Promise<InvoiceResponseDto> {
    const invoice = await this.invoicesRepository.findById(id, tenantId);

    if (!invoice) {
      throw new NotFoundException(`Invoice with ID ${id} not found`);
    }

    return plainToInstance(InvoiceResponseDto, {
      id: invoice.id,
      tenantId: invoice.tenant_id,
      periodMonthYear: invoice.period_month_year,
      status: invoice.status,
      subtotalMinor: Number(invoice.subtotal_minor),
      overageMinor: Number(invoice.overage_minor),
      totalMinor: Number(invoice.total_minor),
      lineItems: invoice.invoice_line_items.map(item => ({
        description: item.description,
        quantity: Number(item.quantity),
        unitPriceMinor: Number(item.unit_price_minor),
        amountMinor: Number(item.amount_minor),
      })),
    });
  }

  async findAll(tenantId: string, query: InvoiceListQueryDto): Promise<InvoiceListResponseDto> {
    const page = query.page || 1;
    const size = query.size || 10;

    const { skip, take } = calculateSkipAndTake({ pageNo: page, pageSize: size });

    const filters: { status?: string; monthYear?: string } = {};
    if (query.status) {
      filters.status = query.status;
    }
    if (query.monthYear) {
      filters.monthYear = query.monthYear;
    }

    const [invoices, totalCount] = await Promise.all([
      this.invoicesRepository.findMany(tenantId, filters, { skip, take }),
      this.invoicesRepository.count(tenantId, filters),
    ]);

    const pagination = getPaginationDetails(totalCount, { pageNo: page, pageSize: size });

    return {
      data: invoices.map(invoice =>
        plainToInstance(InvoiceListItemDto, {
          id: invoice.id,
          periodMonthYear: invoice.period_month_year,
          status: invoice.status,
          totalMinor: Number(invoice.total_minor),
        })
      ),
      pagination: plainToInstance(PaginationDetailsDto, pagination),
    };
  }
}
