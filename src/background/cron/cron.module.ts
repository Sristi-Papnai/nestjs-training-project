import { CronProcessor } from './cron.processor';
import { CronService } from './cron.service';
import { CronScheduler } from './cron.scheduler';
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { DeadLetterQueueModule } from '@dead-letter-queue/dead-letter-queue.module';
import { BillingRolloverQueueProviderModule } from '../queue/billing-rollover/billing-rollover-queue-provider.module';
import { CronQueueProviderModule } from './cron-queue-provider.module';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    DeadLetterQueueModule,
    BillingRolloverQueueProviderModule,
    CronQueueProviderModule, // Provides CronQueue
  ],
  providers: [CronProcessor, CronService, CronScheduler],
  exports: [CronScheduler],
})
export class CronModule {}
