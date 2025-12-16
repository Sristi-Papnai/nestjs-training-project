import { Injectable, Logger } from '@nestjs/common';
import { IWebhookDispatchJob } from '@bg/interfaces/job.interface';
import { WebhooksRepository } from '../../../api/webhooks/repositories/webhooks.repository';
import * as crypto from 'crypto';

const MAX_ATTEMPTS = 5;

@Injectable()
export class WebhookDispatchQueueService {
  private readonly logger = new Logger(WebhookDispatchQueueService.name);

  constructor(private readonly webhooksRepository: WebhooksRepository) {}

  async processWebhookDispatch(data: IWebhookDispatchJob): Promise<void> {
    this.logger.debug(
      `Processing webhook dispatch for tenant ${data.tenantId}, eventType: ${data.eventType}`
    );

    // Load all active webhook endpoints for tenant
    const endpoints = await this.webhooksRepository.findActiveEndpointsByTenant(data.tenantId);

    if (endpoints.length === 0) {
      this.logger.debug(`No active webhook endpoints found for tenant ${data.tenantId}`);
      return;
    }

    this.logger.debug(
      `Found ${endpoints.length} active webhook endpoints for tenant ${data.tenantId}`
    );

    // For each endpoint, create delivery and dispatch
    for (const endpoint of endpoints) {
      await this.dispatchToEndpoint(endpoint.id, endpoint.url, endpoint.secret, data);
    }
  }

  private async dispatchToEndpoint(
    endpointId: string,
    url: string,
    secret: string,
    data: IWebhookDispatchJob
  ): Promise<void> {
    // Create delivery record with PENDING status
    const delivery = await this.webhooksRepository.createDelivery({
      tenantId: data.tenantId,
      endpointId,
      eventType: data.eventType,
      payload: data.payload,
      status: 'PENDING',
    });

    this.logger.debug(`Created delivery ${delivery.id} for endpoint ${endpointId}`);

    // Prepare webhook payload
    const webhookPayload = {
      eventType: data.eventType,
      payload: data.payload,
      timestamp: new Date().toISOString(),
    };

    const rawBody = JSON.stringify(webhookPayload);
    const signature = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

    // Try to dispatch with exponential backoff
    let attempt = 0;
    let lastError: Error | null = null;

    while (attempt < MAX_ATTEMPTS) {
      attempt++;
      const delay = Math.pow(2, attempt - 1) * 1000; // Exponential backoff: 1s, 2s, 4s, 8s, 16s

      if (attempt > 1) {
        this.logger.debug(
          `Retrying delivery ${delivery.id} (attempt ${attempt}/${MAX_ATTEMPTS}) after ${delay}ms delay`
        );
        await this.sleep(delay);
      }

      try {
        // Update attempt count and last attempt time
        await this.webhooksRepository.updateDelivery(delivery.id, {
          attemptCount: attempt,
          lastAttemptAt: new Date(),
        });

        // Make HTTP POST request using fetch
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Event-Type': data.eventType,
            'X-Signature': signature,
            'X-Sent-At': new Date().toISOString(),
          },
          body: JSON.stringify(webhookPayload),
          signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        // Success!
        await this.webhooksRepository.updateDelivery(delivery.id, {
          status: 'SUCCESS',
        });

        this.logger.debug(
          `Successfully delivered webhook ${delivery.id} to endpoint ${endpointId} (attempt ${attempt})`
        );
        return;
      } catch (error) {
        lastError = error as Error;

        if (error instanceof Error && error.name === 'AbortError') {
          // Timeout error
          this.logger.warn(
            `Webhook delivery ${delivery.id} failed: Request timeout (attempt ${attempt}/${MAX_ATTEMPTS})`
          );
        } else if (error instanceof Error) {
          // Other errors
          this.logger.error(
            `Webhook delivery ${delivery.id} failed: ${lastError.message} (attempt ${attempt}/${MAX_ATTEMPTS})`
          );
        } else {
          this.logger.error(
            `Webhook delivery ${delivery.id} failed: Unknown error (attempt ${attempt}/${MAX_ATTEMPTS})`
          );
        }

        // If this was the last attempt, mark as FAILED
        if (attempt >= MAX_ATTEMPTS) {
          await this.webhooksRepository.updateDelivery(delivery.id, {
            status: 'FAILED',
          });

          this.logger.error(
            `Webhook delivery ${delivery.id} failed after ${MAX_ATTEMPTS} attempts. Final error: ${lastError.message}`
          );
        }
      }
    }

    // If we get here, all attempts failed
    throw new Error(
      `Failed to deliver webhook after ${MAX_ATTEMPTS} attempts: ${lastError?.message || 'Unknown error'}`
    );
  }

  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
