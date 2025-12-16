import { BullModule } from '@nestjs/bullmq';
import { QueueName } from '@bg/constants/job.constant';
import { WebhookDispatchQueue } from './webhook-dispatch.queue';
import { Module } from '@nestjs/common';

@Module({
  imports: [
    BullModule.registerQueue({
      name: QueueName.WEBHOOK_DISPATCH,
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
  providers: [WebhookDispatchQueue],
  exports: [WebhookDispatchQueue],
})
export class WebhookDispatchQueueProviderModule {}
