import { DBService } from '@db/db.service';
import { Injectable } from '@nestjs/common';
import { usage_daily, usage_monthly } from '@prisma/client';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class UsageRepository {
  constructor(private readonly db: DBService) {}

  async findDailyUsage(tenantId: string, from: Date, to: Date): Promise<usage_daily[]> {
    return this.db.usage_daily.findMany({
      where: {
        tenant_id: tenantId,
        day: {
          gte: from,
          lte: to,
        },
      },
      orderBy: {
        day: 'asc',
      },
    });
  }

  async findMonthlyUsageByRange(
    tenantId: string,
    fromMonthYear: string,
    toMonthYear: string
  ): Promise<usage_monthly[]> {
    return this.db.usage_monthly.findMany({
      where: {
        tenant_id: tenantId,
        month_year: {
          gte: fromMonthYear,
          lte: toMonthYear,
        },
      },
      orderBy: {
        month_year: 'asc',
      },
    });
  }

  async getCurrentMonthUsage(tenantId: string): Promise<usage_monthly | null> {
    const now = new Date();
    const monthYear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    return this.db.usage_monthly.findFirst({
      where: {
        tenant_id: tenantId,
        month_year: monthYear,
      },
    });
  }

  async findMonthlyUsage(tenantId: string, monthYear: string): Promise<usage_monthly | null> {
    return this.db.usage_monthly.findUnique({
      where: {
        tenant_id_month_year: {
          tenant_id: tenantId,
          month_year: monthYear,
        },
      },
    });
  }

  async upsertDailyUsage(data: {
    tenantId: string;
    day: Date;
    apiCount: number;
    eventCount: number;
    webhookDeliveries: number;
  }): Promise<usage_daily> {
    // Find existing record
    const existing = await this.db.usage_daily.findUnique({
      where: {
        tenant_id_day: {
          tenant_id: data.tenantId,
          day: data.day,
        },
      },
    });

    if (existing) {
      return this.db.usage_daily.update({
        where: { id: existing.id },
        data: {
          api_count: data.apiCount,
          event_count: data.eventCount,
          webhook_deliveries: data.webhookDeliveries,
        },
      });
    }

    return this.db.usage_daily.create({
      data: {
        id: uuidv4(),
        tenant_id: data.tenantId,
        day: data.day,
        api_count: data.apiCount,
        event_count: data.eventCount,
        webhook_deliveries: data.webhookDeliveries,
      },
    });
  }

  async upsertMonthlyUsage(data: {
    tenantId: string;
    monthYear: string;
    apiCount: number;
    eventCount: number;
    webhookDeliveries: number;
    softLimitTriggered: boolean;
    hardLimitTriggered: boolean;
  }): Promise<usage_monthly> {
    // Find existing record
    const existing = await this.db.usage_monthly.findUnique({
      where: {
        tenant_id_month_year: {
          tenant_id: data.tenantId,
          month_year: data.monthYear,
        },
      },
    });

    if (existing) {
      return this.db.usage_monthly.update({
        where: { id: existing.id },
        data: {
          api_count: data.apiCount,
          event_count: data.eventCount,
          webhook_deliveries: data.webhookDeliveries,
          soft_limit_triggered: data.softLimitTriggered,
          hard_limit_triggered: data.hardLimitTriggered,
        },
      });
    }

    return this.db.usage_monthly.create({
      data: {
        id: uuidv4(),
        tenant_id: data.tenantId,
        month_year: data.monthYear,
        api_count: data.apiCount,
        event_count: data.eventCount,
        webhook_deliveries: data.webhookDeliveries,
        soft_limit_triggered: data.softLimitTriggered,
        hard_limit_triggered: data.hardLimitTriggered,
      },
    });
  }

  async findIngestEvent(
    tenantId: string,
    apiKeyId: string,
    idempotencyKey: string
  ): Promise<{ id: string } | null> {
    return this.db.ingest_events.findUnique({
      where: {
        tenant_id_api_key_id_idempotency_key: {
          tenant_id: tenantId,
          api_key_id: apiKeyId,
          idempotency_key: idempotencyKey,
        },
      },
      select: {
        id: true,
      },
    });
  }

  async createIngestEvent(data: {
    tenantId: string;
    apiKeyId: string;
    idempotencyKey: string;
  }): Promise<void> {
    await this.db.ingest_events.create({
      data: {
        id: uuidv4(),
        tenant_id: data.tenantId,
        api_key_id: data.apiKeyId,
        idempotency_key: data.idempotencyKey,
      },
    });
  }
}
