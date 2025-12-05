import { DBService } from '@db/db.service';
import { Injectable } from '@nestjs/common';
import { tenants } from '@prisma/client';

@Injectable()
export class TenantsRepository {
  constructor(private readonly db: DBService) {}

  async create(data: {
    id: string;
    name: string;
    plan_code: string;
  }): Promise<tenants> {
    return this.db.tenants.create({
      data,
    });
  }

  async findById(id: string): Promise<tenants | null> {
    return this.db.tenants.findUnique({
      where: { id },
      include: {
        plans: true,
      },
    });
  }
}
