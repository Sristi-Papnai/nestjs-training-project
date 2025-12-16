import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { AddingJobsToQueueManager } from '@bg/queue-add-manager';
import { BullBoardModule } from '@bull-board/nestjs';
import { ExpressAdapter } from '@bull-board/express';
import { RouteNames } from '@common/route-names';
import { QUEUE_LIST } from '@bg/constants/job.constant';
import { DeadLetterQueueUIModule } from '@dead-letter-queue/deadletter-queue-ui.module';
import { CronUIModule } from '@cron/cron-ui.module';
import { NotificationQueueUIModule } from '@notification-queue/notification-queue-ui.module';
import { EmailQueueUIModule } from '@email-queue/email-queue-ui.module';
import { UsageIngestQueueUIModule } from './queue/usage-ingest/usage-ingest-queue-ui.module';
import { BillingRolloverQueueUIModule } from './queue/billing-rollover/billing-rollover-queue-ui.module';
import { InvoiceGenerateQueueUIModule } from './queue/invoice-generate/invoice-generate-queue-ui.module';
import { WebhookDispatchQueueUIModule } from './queue/webhook-dispatch/webhook-dispatch-queue-ui.module';

@Module({
  imports: [
    BullModule.registerQueue(...QUEUE_LIST.map(name => ({ name }))),
    BullBoardModule.forRoot({
      route: RouteNames.QUEUES_UI,
      adapter: ExpressAdapter,
      boardOptions: {
        uiConfig: {
          boardTitle: 'Queues Monitoring',
        },
      },
    }),
    DeadLetterQueueUIModule,
    CronUIModule,
    NotificationQueueUIModule,
    EmailQueueUIModule,
    UsageIngestQueueUIModule,
    BillingRolloverQueueUIModule,
    InvoiceGenerateQueueUIModule,
    WebhookDispatchQueueUIModule,
  ],
  providers: [AddingJobsToQueueManager],
  exports: [AddingJobsToQueueManager],
})
export class QueueUIModule {}
