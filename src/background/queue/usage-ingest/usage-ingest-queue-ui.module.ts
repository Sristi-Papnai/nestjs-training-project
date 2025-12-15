import { BullModule } from '@nestjs/bullmq';
import { QueueName } from '@bg/constants/job.constant';
import { UsageIngestQueueEvents } from './usage-ingest-queue.events';
import { UsageIngestQueue } from './usage-ingest.queue';
import { BullBoardModule } from '@bull-board/nestjs';
import { BullMQAdapter } from '@bull-board/api/bullMQAdapter';
import { Injectable, Module } from '@nestjs/common';

@Injectable()
export class UsageIngestQueueConfig {
  static getQueueConfig() {
    return BullModule.registerQueue({
      name: QueueName.USAGE_INGEST,
      streams: {
        events: {
          maxLen: 1000,
        },
      },
      defaultJobOptions: {
        removeOnFail: true,
        removeOnComplete: {
          age: 1 * 24 * 3600, // Keep for 1 day
        },
      },
    });
  }

  static getQueueUIConfig() {
    return BullBoardModule.forFeature({
      name: QueueName.USAGE_INGEST,
      adapter: BullMQAdapter,
      options: {
        readOnlyMode: process.env['NODE_ENV'] === 'production' || false,
        displayName: 'Usage Ingest Queue',
        description: 'Queue for processing usage ingestion requests',
      },
    });
  }
}

@Module({
  imports: [UsageIngestQueueConfig.getQueueConfig(), UsageIngestQueueConfig.getQueueUIConfig()],
  providers: [UsageIngestQueueEvents, UsageIngestQueue],
  exports: [UsageIngestQueue],
})
export class UsageIngestQueueUIModule {}
