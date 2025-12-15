import { DBService } from '@db/db.service';
import { Injectable } from '@nestjs/common';
import { api_keys } from '@prisma/client';

@Injectable()
export class ApiKeysRepository {
  constructor(private readonly db: DBService) {}

  async create(data: {
    id: string;
    tenant_id: string;
    name: string;
    prefix: string;
    secret_hash: string;
  }): Promise<api_keys> {
    return this.db.api_keys.create({
      data,
    });
  }

  async findByTenantId(tenantId: string): Promise<api_keys[]> {
    return this.db.api_keys.findMany({
      where: { tenant_id: tenantId },
      orderBy: { id: 'desc' }, // Order by ID (UUIDs are time-ordered)
    });
  }

  async findById(id: string): Promise<api_keys | null> {
    return this.db.api_keys.findFirst({
      where: { id },
    });
  }

  async findByIdAndTenantId(id: string, tenantId: string): Promise<api_keys | null> {
    return this.db.api_keys.findFirst({
      where: {
        id,
        tenant_id: tenantId,
      },
    });
  }

  async findByPrefix(prefix: string): Promise<api_keys | null> {
    return this.db.api_keys.findFirst({
      where: { prefix },
    });
  }

  async update(id: string, data: { active?: boolean; last_used_at?: Date }): Promise<api_keys> {
    return this.db.api_keys.update({
      where: { id },
      data,
    });
  }

  async delete(id: string): Promise<void> {
    await this.db.api_keys.delete({
      where: { id },
    });
  }
}
