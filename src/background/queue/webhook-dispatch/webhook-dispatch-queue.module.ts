import { WebhookDispatchQueueService } from './webhook-dispatch-queue.service';
import { WebhookDispatchProcessor } from './webhook-dispatch.processor';
import { Module } from '@nestjs/common';
import { DeadLetterQueueModule } from '@dead-letter-queue/dead-letter-queue.module';
import { DBModule } from '@db/db.module';
import { WebhooksModule } from '../../../api/webhooks/webhooks.module';

@Module({
  imports: [DBModule, WebhooksModule, DeadLetterQueueModule],
  providers: [WebhookDispatchQueueService, WebhookDispatchProcessor],
})
export class WebhookDispatchQueueModule {}
