import { DBService } from '@db/db.service';
import { Injectable } from '@nestjs/common';
import { invoices, invoice_line_items, Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

export interface InvoiceWithLineItems extends invoices {
  invoice_line_items: invoice_line_items[];
}

@Injectable()
export class InvoicesRepository {
  constructor(private readonly db: DBService) {}

  async findById(id: string, tenantId: string): Promise<InvoiceWithLineItems | null> {
    return this.db.invoices.findFirst({
      where: {
        id,
        tenant_id: tenantId,
      },
      include: {
        invoice_line_items: true,
      },
    });
  }

  async findMany(
    tenantId: string,
    filters: {
      status?: string;
      monthYear?: string;
    },
    pagination: {
      skip: number;
      take: number;
    }
  ): Promise<InvoiceWithLineItems[]> {
    const where: Prisma.invoicesWhereInput = {
      tenant_id: tenantId,
    };

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.monthYear) {
      where.period_month_year = filters.monthYear;
    }

    return this.db.invoices.findMany({
      where,
      include: {
        invoice_line_items: true,
      },
      orderBy: {
        period_month_year: 'desc',
      },
      skip: pagination.skip,
      take: pagination.take,
    });
  }

  async count(tenantId: string, filters: { status?: string; monthYear?: string }): Promise<number> {
    const where: Prisma.invoicesWhereInput = {
      tenant_id: tenantId,
    };

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.monthYear) {
      where.period_month_year = filters.monthYear;
    }

    return this.db.invoices.count({ where });
  }

  async findByTenantAndMonthYear(
    tenantId: string,
    monthYear: string
  ): Promise<InvoiceWithLineItems | null> {
    return this.db.invoices.findUnique({
      where: {
        tenant_id_period_month_year: {
          tenant_id: tenantId,
          period_month_year: monthYear,
        },
      },
      include: {
        invoice_line_items: true,
      },
    });
  }

  async createInvoice(data: {
    tenantId: string;
    periodMonthYear: string;
    status: string;
    subtotalMinor: bigint;
    overageMinor: bigint;
    totalMinor: bigint;
    lineItems: Array<{
      description: string;
      quantity: bigint;
      unitPriceMinor: bigint;
      amountMinor: bigint;
    }>;
  }): Promise<InvoiceWithLineItems> {
    return this.db.$transaction(async tx => {
      const invoice = await tx.invoices.create({
        data: {
          id: uuidv4(),
          tenant_id: data.tenantId,
          period_month_year: data.periodMonthYear,
          status: data.status,
          subtotal_minor: data.subtotalMinor,
          overage_minor: data.overageMinor,
          total_minor: data.totalMinor,
          generated_at: new Date(),
          finalized_at: data.status === 'FINALIZED' ? new Date() : null,
        },
      });

      if (data.lineItems.length > 0) {
        await tx.invoice_line_items.createMany({
          data: data.lineItems.map(item => ({
            id: uuidv4(),
            invoice_id: invoice.id,
            description: item.description,
            quantity: item.quantity,
            unit_price_minor: item.unitPriceMinor,
            amount_minor: item.amountMinor,
          })),
        });
      }

      // Query using transaction client to ensure we see the created invoice
      const invoiceWithLineItems = await tx.invoices.findFirst({
        where: {
          id: invoice.id,
          tenant_id: data.tenantId,
        },
        include: {
          invoice_line_items: true,
        },
      });

      if (!invoiceWithLineItems) {
        throw new Error(
          `Failed to retrieve created invoice ${invoice.id} for tenant ${data.tenantId}`
        );
      }

      return invoiceWithLineItems as InvoiceWithLineItems;
    });
  }

  async updateInvoice(
    id: string,
    tenantId: string,
    data: {
      status?: string;
      finalizedAt?: Date;
      closedAt?: Date;
    }
  ): Promise<InvoiceWithLineItems> {
    const updateData: Prisma.invoicesUpdateInput = {};

    if (data.status !== undefined) {
      updateData.status = data.status;
    }

    if (data.finalizedAt !== undefined) {
      updateData.finalized_at = data.finalizedAt;
    }

    if (data.closedAt !== undefined) {
      updateData.closed_at = data.closedAt;
    }

    await this.db.invoices.update({
      where: {
        id,
        tenant_id: tenantId,
      },
      data: updateData,
    });

    return this.findById(id, tenantId) as Promise<InvoiceWithLineItems>;
  }
}
