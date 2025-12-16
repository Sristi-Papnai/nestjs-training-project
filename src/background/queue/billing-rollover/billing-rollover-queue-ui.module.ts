import { QueueName } from '@bg/constants/job.constant';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { Module } from '@nestjs/common';
import { BillingRolloverQueueProviderModule } from './billing-rollover-queue-provider.module';

@Module({
  imports: [
    BillingRolloverQueueProviderModule,
    BullBoardModule.forFeature({
      name: QueueName.BILLING_ROLLOVER,
      adapter: BullMQAdapter,
      options: {
        readOnlyMode: process.env['NODE_ENV'] === 'production' || false,
        displayName: 'Billing Rollover Queue',
        description: 'Queue for processing monthly billing rollover',
      },
    }),
  ],
  exports: [BillingRolloverQueueProviderModule],
})
export class BillingRolloverQueueUIModule {}
