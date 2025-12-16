import { BullModule } from '@nestjs/bullmq';
import { QueueName } from '@bg/constants/job.constant';
import { BillingRolloverQueue } from './billing-rollover.queue';
import { Module } from '@nestjs/common';

@Module({
  imports: [
    BullModule.registerQueue({
      name: QueueName.BILLING_ROLLOVER,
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
  providers: [BillingRolloverQueue],
  exports: [BillingRolloverQueue],
})
export class BillingRolloverQueueProviderModule {}
