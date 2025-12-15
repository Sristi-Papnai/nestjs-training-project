import { Module } from '@nestjs/common';
import { IngestionController } from './ingestion.controller';
import { IngestionService } from './services/ingestion.service';
import { ApiKeysModule } from '../api-keys/api-keys.module';
import { TenantsModule } from '../tenants/tenants.module';
import { PlansModule } from '../plans/plans.module';
import { UsageModule } from '../usage/usage.module';
import { DBModule } from '@db/db.module';
import { UsageIngestQueueUIModule } from '../../background/queue/usage-ingest/usage-ingest-queue-ui.module';
import { HashingService } from '@common/hashing/hashing.service';
import { BcryptService } from '@common/hashing/bcrypt.service';

@Module({
  imports: [
    DBModule,
    ApiKeysModule,
    TenantsModule,
    PlansModule,
    UsageModule,
    UsageIngestQueueUIModule,
  ],
  controllers: [IngestionController],
  providers: [
    IngestionService,
    {
      provide: HashingService,
      useClass: BcryptService,
    },
  ],
})
export class IngestionModule {}
