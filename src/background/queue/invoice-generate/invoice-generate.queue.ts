import { JobName, QueueName } from '@bg/constants/job.constant';
import { IInvoiceGenerateJob } from '@bg/interfaces/job.interface';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';

@Injectable()
export class InvoiceGenerateQueue {
  private readonly logger = new Logger(InvoiceGenerateQueue.name);

  constructor(@InjectQueue(QueueName.INVOICE_GENERATE) private invoiceGenerateQueue: Queue) {}

  async addInvoiceGenerateJob(data: IInvoiceGenerateJob): Promise<void> {
    this.logger.debug(
      `Adding invoice generate job for tenant ${data.tenantId}, monthYear: ${data.monthYear}`
    );
    await this.invoiceGenerateQueue.add(JobName.INVOICE_GENERATE, data);
  }
}
