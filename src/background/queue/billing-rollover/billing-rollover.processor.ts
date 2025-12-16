import { JobName, QueueName } from '@bg/constants/job.constant';
import { IBillingRolloverJob } from '@bg/interfaces/job.interface';
import { BillingRolloverQueueService } from './billing-rollover-queue.service';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { DeadLetterQueueService } from '@dead-letter-queue/dead-letter-queue.service';

@Processor(QueueName.BILLING_ROLLOVER, {
  concurrency: 1,
  drainDelay: 300,
  stalledInterval: 300000, // 5 minutes
  maxStalledCount: 3,
  limiter: {
    max: 1,
    duration: 60000, // 1 job per minute
  },
})
export class BillingRolloverProcessor extends WorkerHost {
  private readonly logger = new Logger(BillingRolloverProcessor.name);

  constructor(
    private readonly billingRolloverQueueService: BillingRolloverQueueService,
    private readonly dlqService: DeadLetterQueueService
  ) {
    super();
  }

  async process(job: Job<IBillingRolloverJob, any, string>, _token?: string): Promise<any> {
    const logString_ = `Processing job ${job.id} of type ${job.name} with data ${JSON.stringify(job.data)}...`;
    this.logger.debug(logString_, 'BillingRolloverProcessor');
    if (typeof job.log === 'function') job.log(logString_);

    try {
      let result;
      switch (job.name) {
        case JobName.BILLING_ROLLOVER:
          result = await this.billingRolloverQueueService.processBillingRollover(job.data);
          break;
        default:
          throw new Error(`Unknown job name: ${job.name}`);
      }

      const completedLog = `Completed job ${job.id} of type ${job.name}`;
      this.logger.debug(completedLog, 'BillingRolloverProcessor');
      if (typeof job.log === 'function') job.log(completedLog);

      return result;
    } catch (error) {
      const errorLog = `Failed to process job ${job.id} of type ${job.name} with error ${(error as Error)?.message}`;
      this.logger.error(errorLog, (error as Error)?.stack, 'BillingRolloverProcessor');
      if (typeof job.log === 'function') job.log(errorLog);
      throw error;
    }
  }

  @OnWorkerEvent('active')
  async onActive(job: Job) {
    this.logger.debug(`Job ${job.id} is now active`);
    if (typeof job.log === 'function') job.log(`Job ${job.id} is now active`);
  }

  @OnWorkerEvent('completed')
  async onCompleted(job: Job) {
    this.logger.debug(`Job ${job.id} has been completed`);
    if (typeof job.log === 'function') job.log(`Job ${job.id} has been completed`);
  }

  @OnWorkerEvent('failed')
  async onFailed(job: Job) {
    const logString_ = `Job ${job.id} has failed with reason: ${job?.failedReason}`;
    this.logger.error(logString_);
    this.logger.error(job?.stacktrace);
    if (typeof job.log === 'function') job.log(logString_);

    await this.dlqService.addFailedJobToDLQ({
      originalQueueName: QueueName.BILLING_ROLLOVER,
      originalJobId: job.id || '',
      originalJobName: job.name,
      originalJobData: job.data,
      failedReason: job?.failedReason,
      stacktrace: job?.stacktrace,
      timestamp: Date.now(),
    });
  }

  @OnWorkerEvent('stalled')
  async onStalled(job: Job) {
    this.logger.error(`Job ${job.id} has been stalled`);
    if (typeof job.log === 'function') job.log(`Job ${job.id} has been stalled`);

    await this.dlqService.addFailedJobToDLQ({
      originalQueueName: QueueName.BILLING_ROLLOVER,
      originalJobId: job.id || '',
      originalJobName: job.name,
      originalJobData: job.data,
      failedReason: `Job stalled for too long. Current attempts: ${job?.attemptsMade}`,
      timestamp: Date.now(),
    });
  }

  @OnWorkerEvent('error')
  async onError(job: Job, error: Error) {
    const logString_ = `Job ${job.id} has failed with worker error: ${error.message}`;
    this.logger.error(logString_);
    if (typeof job.log === 'function') job.log(logString_);

    await this.dlqService.addFailedJobToDLQ({
      originalQueueName: QueueName.BILLING_ROLLOVER,
      originalJobId: job.id || '',
      originalJobName: job.name,
      originalJobData: job.data,
      failedReason: `Processor error: ${error.message}`,
      stacktrace: error.stack ? error.stack.split('\n') : [],
      timestamp: Date.now(),
    });
  }
}
