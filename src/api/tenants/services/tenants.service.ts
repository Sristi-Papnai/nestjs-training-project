import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { TenantsRepository } from '../repositories/tenants.repository';
import { PlansRepository } from '../../plans/repositories/plans.repository';
import { TenantCurrentDto } from '../dto/tenant-current.dto';
import { UpdateTenantPlanDto } from '../dto/update-tenant-plan.dto';
import { plainToInstance } from 'class-transformer';

@Injectable()
export class TenantsService {
  constructor(
    private readonly tenantsRepository: TenantsRepository,
    private readonly plansRepository: PlansRepository
  ) {}

  async getCurrentTenant(tenantId: string): Promise<TenantCurrentDto> {
    const tenant = await this.tenantsRepository.findById(tenantId);

    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    if (!tenant.plans) {
      throw new NotFoundException('Plan not found for tenant');
    }

    return plainToInstance(TenantCurrentDto, {
      id: tenant.id,
      name: tenant.name,
      plan: {
        code: tenant.plans.code,
        apiLimit: tenant.plans.api_limit,
        eventLimit: tenant.plans.event_limit,
        webhookLimit: tenant.plans.webhook_limit,
      },
    });
  }

  async updateTenantPlan(
    tenantId: string,
    updateDto: UpdateTenantPlanDto
  ): Promise<TenantCurrentDto> {
    // Verify plan exists
    const plan = await this.plansRepository.findByCode(updateDto.planCode);
    if (!plan) {
      throw new NotFoundException(`Plan with code "${updateDto.planCode}" not found`);
    }

    // Get current tenant with plan
    const currentTenant = await this.tenantsRepository.findById(tenantId);
    if (!currentTenant) {
      throw new NotFoundException('Tenant not found');
    }

    // Optional: Check if downgrading and validate usage
    if (currentTenant.plans) {
      const currentPlan = currentTenant.plans;
      const isDowngrade =
        plan.api_limit < currentPlan.api_limit ||
        plan.event_limit < currentPlan.event_limit ||
        plan.webhook_limit < currentPlan.webhook_limit;

      if (isDowngrade) {
        // Get current month's usage
        const currentUsage = await this.tenantsRepository.getCurrentMonthUsage(tenantId);

        if (!currentUsage) {
          // If no usage record exists, allow downgrade
          // This handles the case where tenant hasn't used the service yet
        } else {
          // Check if current usage exceeds any of the new plan's limits
          const exceedsApiLimit = currentUsage.api_count > plan.api_limit;
          const exceedsEventLimit = currentUsage.event_count > plan.event_limit;
          const exceedsWebhookLimit = currentUsage.webhook_deliveries > plan.webhook_limit;

          if (exceedsApiLimit || exceedsEventLimit || exceedsWebhookLimit) {
            const exceededLimits: string[] = [];
            if (exceedsApiLimit) {
              exceededLimits.push(`API calls (${currentUsage.api_count} > ${plan.api_limit})`);
            }
            if (exceedsEventLimit) {
              exceededLimits.push(`Events (${currentUsage.event_count} > ${plan.event_limit})`);
            }
            if (exceedsWebhookLimit) {
              exceededLimits.push(
                `Webhook deliveries (${currentUsage.webhook_deliveries} > ${plan.webhook_limit})`
              );
            }

            throw new BadRequestException(
              `Cannot downgrade: Current usage exceeds new plan limits. Exceeded: ${exceededLimits.join(', ')}`
            );
          }
        }
      }
    }

    // Update tenant plan
    const updatedTenant = await this.tenantsRepository.updatePlan(tenantId, updateDto.planCode);

    if (!updatedTenant.plans) {
      throw new NotFoundException('Plan not found after update');
    }

    return plainToInstance(TenantCurrentDto, {
      id: updatedTenant.id,
      name: updatedTenant.name,
      plan: {
        code: updatedTenant.plans.code,
        apiLimit: updatedTenant.plans.api_limit,
        eventLimit: updatedTenant.plans.event_limit,
        webhookLimit: updatedTenant.plans.webhook_limit,
      },
    });
  }
}
