import { JobName, QueueName } from '@bg/constants/job.constant';
import { IWebhookDispatchJob } from '@bg/interfaces/job.interface';
import { WebhookDispatchQueueService } from './webhook-dispatch-queue.service';
import { OnWorkerEvent, Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { DeadLetterQueueService } from '@dead-letter-queue/dead-letter-queue.service';

@Processor(QueueName.WEBHOOK_DISPATCH, {
  concurrency: 5,
  drainDelay: 300,
  stalledInterval: 300000, // 5 minutes
  maxStalledCount: 3,
  limiter: {
    max: 20,
    duration: 1000, // 20 jobs per second
  },
})
export class WebhookDispatchProcessor extends WorkerHost {
  private readonly logger = new Logger(WebhookDispatchProcessor.name);

  constructor(
    private readonly webhookDispatchQueueService: WebhookDispatchQueueService,
    private readonly dlqService: DeadLetterQueueService
  ) {
    super();
  }

  async process(job: Job<IWebhookDispatchJob, any, string>, _token?: string): Promise<any> {
    const logString_ = `Processing job ${job.id} of type ${job.name} with data ${JSON.stringify(job.data)}...`;
    this.logger.debug(logString_, 'WebhookDispatchProcessor');
    if (typeof job.log === 'function') job.log(logString_);

    try {
      let result;
      switch (job.name) {
        case JobName.WEBHOOK_DISPATCH:
          result = await this.webhookDispatchQueueService.processWebhookDispatch(job.data);
          break;
        default:
          throw new Error(`Unknown job name: ${job.name}`);
      }

      const completedLog = `Completed job ${job.id} of type ${job.name}`;
      this.logger.debug(completedLog, 'WebhookDispatchProcessor');
      if (typeof job.log === 'function') job.log(completedLog);

      return result;
    } catch (error) {
      const errorLog = `Failed to process job ${job.id} of type ${job.name} with error ${(error as Error)?.message}`;
      this.logger.error(errorLog, (error as Error)?.stack, 'WebhookDispatchProcessor');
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
      originalQueueName: QueueName.WEBHOOK_DISPATCH,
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
      originalQueueName: QueueName.WEBHOOK_DISPATCH,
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
      originalQueueName: QueueName.WEBHOOK_DISPATCH,
      originalJobId: job.id || '',
      originalJobName: job.name,
      originalJobData: job.data,
      failedReason: `Processor error: ${error.message}`,
      stacktrace: error.stack ? error.stack.split('\n') : [],
      timestamp: Date.now(),
    });
  }
}
