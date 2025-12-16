import { Injectable, NotFoundException } from '@nestjs/common';
import { WebhooksRepository } from '../repositories/webhooks.repository';
import { CreateWebhookEndpointDto } from '../dto/create-webhook-endpoint.dto';
import { WebhookEndpointResponseDto } from '../dto/webhook-endpoint-response.dto';
import { WebhookDeliveryResponseDto } from '../dto/webhook-delivery-response.dto';
import { WebhookDeliveriesQueryDto } from '../dto/webhook-deliveries-query.dto';
import { plainToInstance } from 'class-transformer';

@Injectable()
export class WebhooksService {
  constructor(private readonly webhooksRepository: WebhooksRepository) {}

  async createEndpoint(
    tenantId: string,
    dto: CreateWebhookEndpointDto
  ): Promise<WebhookEndpointResponseDto> {
    const endpoint = await this.webhooksRepository.createEndpoint({
      tenantId,
      url: dto.url,
      secret: dto.secret,
    });

    return plainToInstance(WebhookEndpointResponseDto, {
      id: endpoint.id,
      tenantId: endpoint.tenant_id,
      url: endpoint.url,
      active: endpoint.active,
      createdAt: endpoint.created_at?.toISOString() || new Date().toISOString(),
    });
  }

  async findEndpoints(tenantId: string): Promise<WebhookEndpointResponseDto[]> {
    const endpoints = await this.webhooksRepository.findEndpointsByTenant(tenantId);

    return endpoints.map(endpoint =>
      plainToInstance(WebhookEndpointResponseDto, {
        id: endpoint.id,
        tenantId: endpoint.tenant_id,
        url: endpoint.url,
        active: endpoint.active,
        createdAt: endpoint.created_at?.toISOString() || new Date().toISOString(),
      })
    );
  }

  async deleteEndpoint(id: string, tenantId: string): Promise<void> {
    const endpoint = await this.webhooksRepository.findEndpointById(id, tenantId);

    if (!endpoint) {
      throw new NotFoundException(`Webhook endpoint with ID ${id} not found`);
    }

    await this.webhooksRepository.deleteEndpoint(id, tenantId);
  }

  async findDeliveries(
    tenantId: string,
    query: WebhookDeliveriesQueryDto
  ): Promise<WebhookDeliveryResponseDto[]> {
    const limit = query.limit || 50;

    const filters: { status?: string; eventType?: string } = {};
    if (query.status) {
      filters.status = query.status;
    }
    if (query.eventType) {
      filters.eventType = query.eventType;
    }

    const deliveries = await this.webhooksRepository.findDeliveries(tenantId, filters, limit);

    return deliveries.map(delivery =>
      plainToInstance(WebhookDeliveryResponseDto, {
        id: delivery.id,
        tenantId: delivery.tenant_id,
        endpointId: delivery.endpoint_id,
        eventType: delivery.event_type,
        payload: delivery.payload as Record<string, any>,
        status: delivery.status,
        attemptCount: delivery.attempt_count,
        lastAttemptAt: delivery.last_attempt_at?.toISOString() || null,
        createdAt: delivery.created_at?.toISOString() || new Date().toISOString(),
      })
    );
  }
}
