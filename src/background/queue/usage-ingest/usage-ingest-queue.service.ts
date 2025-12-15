import { Injectable, Logger } from '@nestjs/common';
import { IUsageIngestJob } from '@bg/interfaces/job.interface';
import { UsageRepository } from '../../../api/usage/repositories/usage.repository';
import { TenantsRepository } from '../../../api/tenants/repositories/tenants.repository';
import { ApiKeysRepository } from '../../../api/api-keys/repositories/api-keys.repository';

@Injectable()
export class UsageIngestQueueService {
  private readonly logger = new Logger(UsageIngestQueueService.name);

  constructor(
    private readonly usageRepository: UsageRepository,
    private readonly tenantsRepository: TenantsRepository,
    private readonly apiKeysRepository: ApiKeysRepository
  ) {}

  async processUsageIngest(data: IUsageIngestJob): Promise<void> {
    this.logger.debug(
      `Processing usage ingest for tenant ${data.tenantId}, type: ${data.type}, count: ${data.count}`
    );

    // 1. Verify API key is still active
    const apiKey = await this.apiKeysRepository.findById(data.apiKeyId);
    if (!apiKey || !apiKey.active) {
      this.logger.warn(`API key ${data.apiKeyId} is inactive or not found, skipping ingestion`);
      return;
    }

    // 2. Check idempotency if idempotency key is provided
    if (data.idempotencyKey) {
      const existingEvent = await this.usageRepository.findIngestEvent(
        data.tenantId,
        data.apiKeyId,
        data.idempotencyKey
      );

      if (existingEvent) {
        this.logger.debug(`Idempotency key ${data.idempotencyKey} already processed, skipping`);
        return; // Already processed
      }
    }

    // 3. Resolve date/month from timestamp
    const timestamp = new Date(data.timestamp);
    const day = new Date(
      Date.UTC(timestamp.getUTCFullYear(), timestamp.getUTCMonth(), timestamp.getUTCDate())
    );
    const monthYear = `${timestamp.getUTCFullYear()}-${String(timestamp.getUTCMonth() + 1).padStart(2, '0')}`;

    // 4. Get current usage or initialize
    const dailyRecords = await this.usageRepository.findDailyUsage(data.tenantId, day, day);
    const existingDaily = dailyRecords[0] || null;
    const existingMonthly = await this.usageRepository.getCurrentMonthUsage(data.tenantId);

    // 5. Calculate new counts
    const currentDailyApi = existingDaily?.api_count || 0;
    const currentDailyEvent = existingDaily?.event_count || 0;
    const currentDailyWebhook = existingDaily?.webhook_deliveries || 0;

    const currentMonthlyApi = existingMonthly?.api_count || 0;
    const currentMonthlyEvent = existingMonthly?.event_count || 0;
    const currentMonthlyWebhook = existingMonthly?.webhook_deliveries || 0;

    // Update daily usage
    await this.usageRepository.upsertDailyUsage({
      tenantId: data.tenantId,
      day,
      apiCount: data.type === 'API' ? currentDailyApi + data.count : currentDailyApi,
      eventCount: data.type === 'EVENT' ? currentDailyEvent + data.count : currentDailyEvent,
      webhookDeliveries:
        data.type === 'WEBHOOK' ? currentDailyWebhook + data.count : currentDailyWebhook,
    });

    // Update monthly usage
    const updatedMonthlyApi =
      data.type === 'API' ? currentMonthlyApi + data.count : currentMonthlyApi;
    const updatedMonthlyEvent =
      data.type === 'EVENT' ? currentMonthlyEvent + data.count : currentMonthlyEvent;
    const updatedMonthlyWebhook =
      data.type === 'WEBHOOK' ? currentMonthlyWebhook + data.count : currentMonthlyWebhook;

    // 6. Get tenant plan to check limits
    const tenant = await this.tenantsRepository.findById(data.tenantId);
    if (!tenant || !tenant.plans) {
      this.logger.error(`Tenant ${data.tenantId} or plan not found`);
      throw new Error(`Tenant ${data.tenantId} or plan not found`);
    }

    const plan = tenant.plans;
    const softApiLimit = Math.floor(plan.api_limit * Number(plan.soft_limit_ratio));
    const softEventLimit = Math.floor(plan.event_limit * Number(plan.soft_limit_ratio));
    const softWebhookLimit = Math.floor(plan.webhook_limit * Number(plan.soft_limit_ratio));

    // 7. Check and update soft/hard limits
    let softLimitTriggered = existingMonthly?.soft_limit_triggered || false;
    let hardLimitTriggered = existingMonthly?.hard_limit_triggered || false;

    // Check API limits
    if (updatedMonthlyApi >= plan.api_limit) {
      hardLimitTriggered = true;
      this.logger.warn(
        `Hard limit exceeded for tenant ${data.tenantId}, metric: api, limit: ${plan.api_limit}, current: ${updatedMonthlyApi}`
      );
    } else if (updatedMonthlyApi >= softApiLimit && !existingMonthly?.soft_limit_triggered) {
      softLimitTriggered = true;
      await this.usageRepository.upsertMonthlyUsage({
        tenantId: data.tenantId,
        monthYear,
        apiCount: updatedMonthlyApi,
        eventCount: updatedMonthlyEvent,
        webhookDeliveries: updatedMonthlyWebhook,
        softLimitTriggered: true,
        hardLimitTriggered: false,
      });
      this.logger.warn(
        `Soft limit triggered for tenant ${data.tenantId}, metric: api, limit: ${softApiLimit}, current: ${updatedMonthlyApi}`
      );
      // TODO: Dispatch webhook for soft limit
    }

    // Check event limits
    if (updatedMonthlyEvent >= plan.event_limit) {
      hardLimitTriggered = true;
      this.logger.warn(
        `Hard limit exceeded for tenant ${data.tenantId}, metric: event, limit: ${plan.event_limit}, current: ${updatedMonthlyEvent}`
      );
    } else if (updatedMonthlyEvent >= softEventLimit && !existingMonthly?.soft_limit_triggered) {
      softLimitTriggered = true;
      await this.usageRepository.upsertMonthlyUsage({
        tenantId: data.tenantId,
        monthYear,
        apiCount: updatedMonthlyApi,
        eventCount: updatedMonthlyEvent,
        webhookDeliveries: updatedMonthlyWebhook,
        softLimitTriggered: true,
        hardLimitTriggered: false,
      });
      this.logger.warn(
        `Soft limit triggered for tenant ${data.tenantId}, metric: event, limit: ${softEventLimit}, current: ${updatedMonthlyEvent}`
      );
      // TODO: Dispatch webhook for soft limit
    }

    // Check webhook limits
    if (updatedMonthlyWebhook >= plan.webhook_limit) {
      hardLimitTriggered = true;
      this.logger.warn(
        `Hard limit exceeded for tenant ${data.tenantId}, metric: webhook, limit: ${plan.webhook_limit}, current: ${updatedMonthlyWebhook}`
      );
    } else if (
      updatedMonthlyWebhook >= softWebhookLimit &&
      !existingMonthly?.soft_limit_triggered
    ) {
      softLimitTriggered = true;
      await this.usageRepository.upsertMonthlyUsage({
        tenantId: data.tenantId,
        monthYear,
        apiCount: updatedMonthlyApi,
        eventCount: updatedMonthlyEvent,
        webhookDeliveries: updatedMonthlyWebhook,
        softLimitTriggered: true,
        hardLimitTriggered: false,
      });
      this.logger.warn(
        `Soft limit triggered for tenant ${data.tenantId}, metric: webhook, limit: ${softWebhookLimit}, current: ${updatedMonthlyWebhook}`
      );
      // TODO: Dispatch webhook for soft limit
    }

    // 8. Upsert monthly usage with final counts and limit flags
    await this.usageRepository.upsertMonthlyUsage({
      tenantId: data.tenantId,
      monthYear,
      apiCount: updatedMonthlyApi,
      eventCount: updatedMonthlyEvent,
      webhookDeliveries: updatedMonthlyWebhook,
      softLimitTriggered: softLimitTriggered || existingMonthly?.soft_limit_triggered || false,
      hardLimitTriggered: hardLimitTriggered || existingMonthly?.hard_limit_triggered || false,
    });

    // 9. Record idempotency event if provided
    if (data.idempotencyKey) {
      await this.usageRepository.createIngestEvent({
        tenantId: data.tenantId,
        apiKeyId: data.apiKeyId,
        idempotencyKey: data.idempotencyKey,
      });
    }

    this.logger.debug(
      `Successfully processed usage ingest for tenant ${data.tenantId}, type: ${data.type}, count: ${data.count}`
    );
  }
}
