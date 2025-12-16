import { CronJobName, QueueName } from '@bg/constants/job.constant';

export interface IEmailJob {
  email: string;
  customerName?: string;
}

export interface IOtpEmailJob extends IEmailJob {
  otp: number;
  passwordResetLink?: string;
  passwordSetLink?: string;
}

export interface IMediaUploadJob {
  file: Express.Multer.File;
  metadata?: Record<string, any>;
}

export interface ICronJob {
  jobType: CronJobName;
  data?: any;
  options?: {
    priority?: number;
    timestamp?: number;
  };
}

export interface INotificationJob {
  deviceTokens: string[];
  subject: string;
  message: string;
  url: string;
  data: Record<string, any>;
}

export interface INotificationTopicJob {
  topic: string;
  subject: string;
  message: string;
  url: string;
  data: Record<string, any>;
}

export interface ISendNotificationJob {
  user_ids: string[];
  subject: string;
  message: string;
  url: string;
  notification_type: string;
  data?: Record<string, any>;
}

export interface IDLQFailedJobData {
  originalQueueName: QueueName;
  originalJobId: string;
  originalJobName: string;
  originalJobData: any;
  failedReason: string;
  stacktrace?: string[];
  timestamp: number;
}

export interface IUsageIngestJob {
  tenantId: string;
  apiKeyId: string;
  idempotencyKey?: string;
  type: 'API' | 'EVENT' | 'WEBHOOK';
  count: number;
  timestamp: string; // ISO string in UTC
}

export interface IBillingRolloverJob {
  monthYear: string; // e.g. '2025-11'
}

export interface IInvoiceGenerateJob {
  tenantId: string;
  monthYear: string; // e.g. '2025-11'
}

export interface IWebhookDispatchJob {
  tenantId: string;
  eventType: 'quota.soft_exceeded' | 'quota.hard_exceeded' | 'invoice.generated';
  payload: any;
}
