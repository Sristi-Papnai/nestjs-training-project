import { DBService } from '@db/db.service';
import { Injectable } from '@nestjs/common';
import { tenants, Prisma } from '@prisma/client';

export type TenantWithPlan = Prisma.tenantsGetPayload<{
  include: { plans: true };
}>;

@Injectable()
export class TenantsRepository {
  constructor(private readonly db: DBService) {}

  async create(data: { id: string; name: string; plan_code: string }): Promise<tenants> {
    return this.db.tenants.create({
      data,
    });
  }

  async findById(id: string): Promise<TenantWithPlan | null> {
    return this.db.tenants.findUnique({
      where: { id },
      include: {
        plans: true,
      },
    });
  }

  async updatePlan(tenantId: string, planCode: string): Promise<TenantWithPlan> {
    return this.db.tenants.update({
      where: { id: tenantId },
      data: { plan_code: planCode },
      include: {
        plans: true,
      },
    });
  }

  async getCurrentMonthUsage(tenantId: string): Promise<{
    api_count: number;
    event_count: number;
    webhook_deliveries: number;
  }> {
    const now = new Date();
    const monthYear = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const usage = await this.db.usage_monthly.findFirst({
      where: {
        tenant_id: tenantId,
        month_year: monthYear,
      },
    });

    if (!usage) {
      // Return zero usage if no record exists for current month
      return {
        api_count: 0,
        event_count: 0,
        webhook_deliveries: 0,
      };
    }

    return {
      api_count: usage.api_count,
      event_count: usage.event_count,
      webhook_deliveries: usage.webhook_deliveries,
    };
  }
}
