import { QueueName } from '@bg/constants/job.constant';
import { CronQueueEvents } from '@cron/cron.events';
import { CronScheduler } from '@cron/cron.scheduler';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { BullBoardModule } from '@bull-board/nestjs';
import { Module } from '@nestjs/common';
import { BillingRolloverQueueProviderModule } from '../queue/billing-rollover/billing-rollover-queue-provider.module';
import { CronQueueProviderModule } from './cron-queue-provider.module';

@Module({
  imports: [
    CronQueueProviderModule, // Provides CronQueue and registers the queue
    BullBoardModule.forFeature({
      name: QueueName.CRON,
      adapter: BullMQAdapter,
      options: {
        readOnlyMode: process.env['NODE_ENV'] === 'production' || false,
        displayName: 'CRON Queue',
        description: 'Queue for CRON jobs',
      },
    }),
    BillingRolloverQueueProviderModule,
  ],
  providers: [CronQueueEvents, CronScheduler],
  exports: [CronQueueProviderModule, CronScheduler], // Export CronQueueProviderModule to expose CronQueue
})
export class CronUIModule {}
