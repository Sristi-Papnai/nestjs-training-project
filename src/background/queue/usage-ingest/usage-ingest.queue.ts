import { JobName, QueueName } from '@bg/constants/job.constant';
import { IUsageIngestJob } from '@bg/interfaces/job.interface';
import { InjectQueue } from '@nestjs/bullmq';
import { Injectable, Logger } from '@nestjs/common';
import { Queue } from 'bullmq';

@Injectable()
export class UsageIngestQueue {
  private readonly logger = new Logger(UsageIngestQueue.name);

  constructor(@InjectQueue(QueueName.USAGE_INGEST) private usageIngestQueue: Queue) {}

  async addUsageIngestJob(data: IUsageIngestJob): Promise<void> {
    this.logger.debug(
      `Adding usage ingest job for tenant ${data.tenantId}, type: ${data.type}, count: ${data.count}`
    );
    await this.usageIngestQueue.add(JobName.USAGE_INGEST, data);
  }
}
