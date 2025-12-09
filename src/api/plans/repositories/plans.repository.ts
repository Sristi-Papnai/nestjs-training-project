import { DBService } from '@db/db.service';
import { Injectable } from '@nestjs/common';
import { plans } from '@prisma/client';

@Injectable()
export class PlansRepository {
  constructor(private readonly db: DBService) {}

  async findByCode(code: string): Promise<plans | null> {
    return this.db.plans.findUnique({
      where: { code },
    });
  }

  async findDefaultPlan(): Promise<plans | null> {
    return this.db.plans.findFirst({
      where: { code: 'STARTUP' },
    });
  }

  async findAll(): Promise<plans[]> {
    return this.db.plans.findMany({
      orderBy: {
        created_at: 'asc',
      },
    });
  }
}
