import { BullModule } from '@nestjs/bullmq';
import { QueueName } from '@bg/constants/job.constant';
import { InvoiceGenerateQueue } from './invoice-generate.queue';
import { Module } from '@nestjs/common';

@Module({
  imports: [
    BullModule.registerQueue({
      name: QueueName.INVOICE_GENERATE,
      streams: {
        events: {
          maxLen: 1000,
        },
      },
      defaultJobOptions: {
        removeOnFail: true,
        removeOnComplete: {
          age: 7 * 24 * 3600, // Keep for 7 days
        },
      },
    }),
  ],
  providers: [InvoiceGenerateQueue],
  exports: [InvoiceGenerateQueue],
})
export class InvoiceGenerateQueueProviderModule {}
