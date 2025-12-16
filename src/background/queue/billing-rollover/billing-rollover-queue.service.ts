import { Injectable, Logger } from '@nestjs/common';
import { IBillingRolloverJob } from '@bg/interfaces/job.interface';
import { DBService } from '@db/db.service';
import { InvoiceGenerateQueue } from '../invoice-generate/invoice-generate.queue';

@Injectable()
export class BillingRolloverQueueService {
  private readonly logger = new Logger(BillingRolloverQueueService.name);

  constructor(
    private readonly db: DBService,
    private readonly invoiceGenerateQueue: InvoiceGenerateQueue
  ) {}

  async processBillingRollover(data: IBillingRolloverJob): Promise<void> {
    this.logger.debug(`Processing billing rollover for monthYear: ${data.monthYear}`);

    // Get all tenants
    const tenants = await this.db.tenants.findMany({
      select: {
        id: true,
      },
    });

    this.logger.debug(`Found ${tenants.length} tenants to process`);

    // For each tenant, check if invoice exists for monthYear
    for (const tenant of tenants) {
      const existingInvoice = await this.db.invoices.findUnique({
        where: {
          tenant_id_period_month_year: {
            tenant_id: tenant.id,
            period_month_year: data.monthYear,
          },
        },
      });

      // Always enqueue invoice-generate job
      // - If no invoice exists: creates new invoice and sends webhook
      // - If invoice exists: uses existing invoice and still sends webhook (for re-notification)
      if (!existingInvoice) {
        this.logger.debug(
          `No invoice found for tenant ${tenant.id} and monthYear ${data.monthYear}, enqueueing invoice-generate job`
        );
      } else {
        this.logger.debug(
          `Invoice already exists for tenant ${tenant.id} and monthYear ${data.monthYear}, will regenerate and send webhook`
        );
      }

      await this.invoiceGenerateQueue.addInvoiceGenerateJob({
        tenantId: tenant.id,
        monthYear: data.monthYear,
      });
    }

    this.logger.debug(`Completed billing rollover processing for monthYear: ${data.monthYear}`);
  }
}
