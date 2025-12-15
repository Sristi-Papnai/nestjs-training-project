import { UsageIngestQueueService } from './usage-ingest-queue.service';
import { UsageIngestProcessor } from './usage-ingest.processor';
import { Module } from '@nestjs/common';
import { DeadLetterQueueModule } from '@dead-letter-queue/dead-letter-queue.module';
import { DBModule } from '@db/db.module';
import { TenantsModule } from '../../../api/tenants/tenants.module';
import { ApiKeysModule } from '../../../api/api-keys/api-keys.module';
import { UsageModule } from '../../../api/usage/usage.module';

@Module({
  imports: [DBModule, TenantsModule, ApiKeysModule, UsageModule, DeadLetterQueueModule],
  providers: [UsageIngestQueueService, UsageIngestProcessor],
})
export class UsageIngestQueueModule {}
