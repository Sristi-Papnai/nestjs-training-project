import { QueueName } from '@bg/constants/job.constant';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { Module } from '@nestjs/common';
import { WebhookDispatchQueueProviderModule } from './webhook-dispatch-queue-provider.module';

@Module({
  imports: [
    WebhookDispatchQueueProviderModule,
    BullBoardModule.forFeature({
      name: QueueName.WEBHOOK_DISPATCH,
      adapter: BullMQAdapter,
      options: {
        readOnlyMode: process.env['NODE_ENV'] === 'production' || false,
        displayName: 'Webhook Dispatch Queue',
        description: 'Queue for dispatching webhooks to endpoints',
      },
    }),
  ],
  exports: [WebhookDispatchQueueProviderModule],
})
export class WebhookDispatchQueueUIModule {}
