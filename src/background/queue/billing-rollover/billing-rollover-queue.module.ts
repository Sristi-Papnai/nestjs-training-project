import { BillingRolloverQueueService } from './billing-rollover-queue.service';
import { BillingRolloverProcessor } from './billing-rollover.processor';
import { Module, forwardRef } from '@nestjs/common';
import { DeadLetterQueueModule } from '@dead-letter-queue/dead-letter-queue.module';
import { DBModule } from '@db/db.module';
import { InvoiceGenerateQueueProviderModule } from '../invoice-generate/invoice-generate-queue-provider.module';

@Module({
  imports: [DBModule, forwardRef(() => InvoiceGenerateQueueProviderModule), DeadLetterQueueModule],
  providers: [BillingRolloverQueueService, BillingRolloverProcessor],
})
export class BillingRolloverQueueModule {}
