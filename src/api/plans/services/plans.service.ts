import { Injectable } from '@nestjs/common';
import { PlansRepository } from '../repositories/plans.repository';
import { PlanDto } from '../dto/plan.dto';
import { plainToInstance } from 'class-transformer';

@Injectable()
export class PlansService {
  constructor(private readonly plansRepository: PlansRepository) {}

  async findAll(): Promise<PlanDto[]> {
    const plans = await this.plansRepository.findAll();
    return plans.map(plan =>
      plainToInstance(PlanDto, {
        code: plan.code,
        name: plan.name,
        apiLimit: plan.api_limit,
        eventLimit: plan.event_limit,
        webhookLimit: plan.webhook_limit,
        maxUsers: plan.max_users,
      })
    );
  }
}
