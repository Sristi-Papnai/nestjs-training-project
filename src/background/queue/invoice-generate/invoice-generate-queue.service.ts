import { Injectable, Logger } from '@nestjs/common';
import { IInvoiceGenerateJob } from '@bg/interfaces/job.interface';
import { DBService } from '@db/db.service';
import { InvoicesRepository } from '../../../api/invoices/repositories/invoices.repository';
import { TenantsRepository } from '../../../api/tenants/repositories/tenants.repository';
import { PlansRepository } from '../../../api/plans/repositories/plans.repository';
import { UsageRepository } from '../../../api/usage/repositories/usage.repository';
import { WebhookDispatchQueue } from '../webhook-dispatch/webhook-dispatch.queue';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class InvoiceGenerateQueueService {
  private readonly logger = new Logger(InvoiceGenerateQueueService.name);

  constructor(
    private readonly db: DBService,
    private readonly invoicesRepository: InvoicesRepository,
    private readonly tenantsRepository: TenantsRepository,
    private readonly plansRepository: PlansRepository,
    private readonly usageRepository: UsageRepository,
    private readonly webhookDispatchQueue: WebhookDispatchQueue
  ) {}

  async processInvoiceGenerate(data: IInvoiceGenerateJob): Promise<void> {
    this.logger.debug(
      `Processing invoice generation for tenant ${data.tenantId}, monthYear: ${data.monthYear}`
    );

    // Load tenant
    const tenant = await this.tenantsRepository.findById(data.tenantId);
    if (!tenant) {
      throw new Error(`Tenant ${data.tenantId} not found`);
    }

    // Load plan
    const plan = await this.plansRepository.findByCode(tenant.plan_code);
    if (!plan) {
      throw new Error(`Plan ${tenant.plan_code} not found`);
    }

    // Load usage_monthly for the monthYear
    const usageMonthly = await this.usageRepository.findMonthlyUsage(data.tenantId, data.monthYear);

    if (!usageMonthly) {
      this.logger.warn(
        `No monthly usage found for tenant ${data.tenantId} and monthYear ${data.monthYear}, creating invoice with zero usage`
      );
    }

    // Compute overages
    const apiCount = usageMonthly?.api_count || 0;
    const eventCount = usageMonthly?.event_count || 0;
    const webhookDeliveries = usageMonthly?.webhook_deliveries || 0;

    const overApi = Math.max(0, apiCount - plan.api_limit);
    const overEvent = Math.max(0, eventCount - plan.event_limit);
    const overWebhook = Math.max(0, webhookDeliveries - plan.webhook_limit);
    const overTotalUnits = Math.ceil((overApi + overEvent + overWebhook) / 1000);
    const overageMinor = BigInt(overTotalUnits) * plan.overage_per_1000_minor;

    // Create or update invoice
    const existingInvoice = await this.invoicesRepository.findByTenantAndMonthYear(
      data.tenantId,
      data.monthYear
    );

    let invoice;
    if (existingInvoice && existingInvoice.status === 'DRAFT') {
      // Update existing DRAFT invoice with recalculated amounts
      const subtotalMinor = BigInt(0);
      const totalMinor = subtotalMinor + overageMinor;

      // Delete existing line items and create new ones
      await this.db.invoice_line_items.deleteMany({
        where: {
          invoice_id: existingInvoice.id,
        },
      });

      // Create new line items
      if (overTotalUnits > 0) {
        await this.db.invoice_line_items.createMany({
          data: [
            {
              id: uuidv4(),
              invoice_id: existingInvoice.id,
              description: `Overage usage for ${data.monthYear} (${overTotalUnits * 1000} units)`,
              quantity: BigInt(overTotalUnits * 1000),
              unit_price_minor: plan.overage_per_1000_minor / BigInt(1000),
              amount_minor: overageMinor,
            },
          ],
        });
      }

      // Update invoice amounts and finalize
      invoice = await this.invoicesRepository.updateInvoice(existingInvoice.id, data.tenantId, {
        status: 'FINALIZED',
        finalizedAt: new Date(),
      });

      // Update amounts directly
      await this.db.invoices.update({
        where: { id: existingInvoice.id },
        data: {
          subtotal_minor: BigInt(0),
          overage_minor: overageMinor,
          total_minor: totalMinor,
        },
      });

      // Reload invoice with line items
      invoice = await this.invoicesRepository.findById(existingInvoice.id, data.tenantId);
    } else if (existingInvoice) {
      // Invoice already finalized, skip update but still send webhook for re-notification
      this.logger.debug(
        `Invoice ${existingInvoice.id} already finalized for tenant ${data.tenantId}, monthYear: ${data.monthYear}, skipping update but will send webhook`
      );
      invoice = existingInvoice;
    } else {
      // Create new invoice
      const subtotalMinor = BigInt(0); // No base fee modeled
      const totalMinor = subtotalMinor + overageMinor;

      // Create line items
      const lineItems: Array<{
        description: string;
        quantity: bigint;
        unitPriceMinor: bigint;
        amountMinor: bigint;
      }> = [];

      if (overTotalUnits > 0) {
        lineItems.push({
          description: `Overage usage for ${data.monthYear} (${overTotalUnits * 1000} units)`,
          quantity: BigInt(overTotalUnits * 1000),
          unitPriceMinor: plan.overage_per_1000_minor / BigInt(1000),
          amountMinor: overageMinor,
        });
      }

      invoice = await this.invoicesRepository.createInvoice({
        tenantId: data.tenantId,
        periodMonthYear: data.monthYear,
        status: 'FINALIZED',
        subtotalMinor,
        overageMinor,
        totalMinor,
        lineItems,
      });
    }

    if (!invoice) {
      throw new Error(
        `Failed to create/update invoice for tenant ${data.tenantId}, monthYear: ${data.monthYear}`
      );
    }

    this.logger.debug(
      `Invoice ${invoice.id} created/updated for tenant ${data.tenantId}, monthYear: ${data.monthYear}`
    );

    // Enqueue webhook-dispatch for invoice.generated
    await this.webhookDispatchQueue.addWebhookDispatchJob({
      tenantId: data.tenantId,
      eventType: 'invoice.generated',
      payload: {
        invoiceId: invoice.id,
        tenantId: data.tenantId,
        periodMonthYear: data.monthYear,
        totalMinor: Number(invoice.total_minor),
        status: invoice.status,
      },
    });
  }
}
