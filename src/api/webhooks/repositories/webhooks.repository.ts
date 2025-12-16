import { DBService } from '@db/db.service';
import { Injectable } from '@nestjs/common';
import { webhook_endpoints, webhook_deliveries, Prisma } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class WebhooksRepository {
  constructor(private readonly db: DBService) {}

  async createEndpoint(data: {
    tenantId: string;
    url: string;
    secret: string;
  }): Promise<webhook_endpoints> {
    return this.db.webhook_endpoints.create({
      data: {
        id: uuidv4(),
        tenant_id: data.tenantId,
        url: data.url,
        secret: data.secret,
        active: true,
      },
    });
  }

  async findEndpointsByTenant(tenantId: string): Promise<webhook_endpoints[]> {
    return this.db.webhook_endpoints.findMany({
      where: {
        tenant_id: tenantId,
      },
      orderBy: {
        created_at: 'desc',
      },
    });
  }

  async findEndpointById(id: string, tenantId: string): Promise<webhook_endpoints | null> {
    return this.db.webhook_endpoints.findFirst({
      where: {
        id,
        tenant_id: tenantId,
      },
    });
  }

  async deleteEndpoint(id: string, tenantId: string): Promise<void> {
    await this.db.webhook_endpoints.deleteMany({
      where: {
        id,
        tenant_id: tenantId,
      },
    });
  }

  async findActiveEndpointsByTenant(tenantId: string): Promise<webhook_endpoints[]> {
    return this.db.webhook_endpoints.findMany({
      where: {
        tenant_id: tenantId,
        active: true,
      },
    });
  }

  async createDelivery(data: {
    tenantId: string;
    endpointId: string;
    eventType: string;
    payload: Record<string, any>;
    status: string;
  }): Promise<webhook_deliveries> {
    return this.db.webhook_deliveries.create({
      data: {
        id: uuidv4(),
        tenant_id: data.tenantId,
        endpoint_id: data.endpointId,
        event_type: data.eventType,
        payload: data.payload as Prisma.InputJsonValue,
        status: data.status,
        attempt_count: 0,
      },
    });
  }

  async findDeliveries(
    tenantId: string,
    filters: {
      status?: string;
      eventType?: string;
    },
    limit: number = 50
  ): Promise<webhook_deliveries[]> {
    const where: Prisma.webhook_deliveriesWhereInput = {
      tenant_id: tenantId,
    };

    if (filters.status) {
      where.status = filters.status;
    }

    if (filters.eventType) {
      where.event_type = filters.eventType;
    }

    return this.db.webhook_deliveries.findMany({
      where,
      orderBy: {
        created_at: 'desc',
      },
      take: limit,
    });
  }

  async updateDelivery(
    id: string,
    data: {
      status?: string;
      attemptCount?: number;
      lastAttemptAt?: Date;
    }
  ): Promise<webhook_deliveries> {
    const updateData: Prisma.webhook_deliveriesUpdateInput = {};

    if (data.status !== undefined) {
      updateData.status = data.status;
    }

    if (data.attemptCount !== undefined) {
      updateData.attempt_count = data.attemptCount;
    }

    if (data.lastAttemptAt !== undefined) {
      updateData.last_attempt_at = data.lastAttemptAt;
    }

    return this.db.webhook_deliveries.update({
      where: { id },
      data: updateData,
    });
  }
}
