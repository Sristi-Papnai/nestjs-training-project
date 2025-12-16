import { JobName, QueueName } from '@bg/constants/job.constant';
import { IBillingRolloverJob } from '@bg/interfaces/job.interface';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';

@Injectable()
export class BillingRolloverQueue {
  private readonly logger = new Logger(BillingRolloverQueue.name);

  constructor(@InjectQueue(QueueName.BILLING_ROLLOVER) private billingRolloverQueue: Queue) {}

  async addBillingRolloverJob(data: IBillingRolloverJob): Promise<void> {
    this.logger.debug(`Adding billing rollover job for monthYear: ${data.monthYear}`);
    await this.billingRolloverQueue.add(JobName.BILLING_ROLLOVER, data);
  }
}
