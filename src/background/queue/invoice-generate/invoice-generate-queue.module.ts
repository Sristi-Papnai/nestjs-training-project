import { InvoiceGenerateQueueService } from './invoice-generate-queue.service';
import { InvoiceGenerateProcessor } from './invoice-generate.processor';
import { Module, forwardRef } from '@nestjs/common';
import { DeadLetterQueueModule } from '@dead-letter-queue/dead-letter-queue.module';
import { DBModule } from '@db/db.module';
import { TenantsModule } from '../../../api/tenants/tenants.module';
import { PlansModule } from '../../../api/plans/plans.module';
import { UsageModule } from '../../../api/usage/usage.module';
import { InvoicesModule } from '../../../api/invoices/invoices.module';
import { WebhookDispatchQueueProviderModule } from '../webhook-dispatch/webhook-dispatch-queue-provider.module';

@Module({
  imports: [
    DBModule,
    TenantsModule,
    PlansModule,
    UsageModule,
    InvoicesModule,
    forwardRef(() => WebhookDispatchQueueProviderModule),
    DeadLetterQueueModule,
  ],
  providers: [InvoiceGenerateQueueService, InvoiceGenerateProcessor],
})
export class InvoiceGenerateQueueModule {}
