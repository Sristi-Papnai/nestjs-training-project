import { CronQueue } from '@cron/cron.queue';
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BillingRolloverQueue } from '../queue/billing-rollover/billing-rollover.queue';

@Injectable()
export class CronScheduler implements OnModuleInit {
  private readonly logger = new Logger(CronScheduler.name);

  constructor(
    private readonly cronQueue: CronQueue,
    private readonly billingRolloverQueue: BillingRolloverQueue
  ) {}

  async onModuleInit() {
    this.logger.debug('CronScheduler initialized');
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT)
  async scheduleDailyCleanup() {
    this.logger.debug('Scheduling daily mail job');
    await this.cronQueue.addDailyMailJob();
  }

  /**
   * Monthly billing rollover: Runs on the 1st day of each month at 1 AM UTC
   * Cron expression: '0 1 1 * *'
   * - 0: minute (0th minute)
   * - 1: hour (1 AM)
   * - 1: day of month (1st day)
   * - *: month (every month)
   * - *: day of week (any day)
   */
  @Cron('0 1 1 * *')
  async scheduleMonthlyBillingRollover() {
    const now = new Date();
    const monthYear = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

    this.logger.debug(`Scheduling monthly billing rollover for monthYear: ${monthYear}`);
    await this.billingRolloverQueue.addBillingRolloverJob({ monthYear });
  }
}
