import { QueueName } from '@bg/constants/job.constant';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { Module } from '@nestjs/common';
import { InvoiceGenerateQueueProviderModule } from './invoice-generate-queue-provider.module';

@Module({
  imports: [
    InvoiceGenerateQueueProviderModule,
    BullBoardModule.forFeature({
      name: QueueName.INVOICE_GENERATE,
      adapter: BullMQAdapter,
      options: {
        readOnlyMode: process.env['NODE_ENV'] === 'production' || false,
        displayName: 'Invoice Generate Queue',
        description: 'Queue for generating invoices',
      },
    }),
  ],
  exports: [InvoiceGenerateQueueProviderModule],
})
export class InvoiceGenerateQueueUIModule {}
