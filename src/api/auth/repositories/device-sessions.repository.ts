import { DBService } from '@db/db.service';
import { Injectable } from '@nestjs/common';
import { device_sessions } from '@prisma/client';

@Injectable()
export class DeviceSessionsRepository {
  constructor(private readonly db: DBService) {}

  async create(data: {
    id: string;
    user_id: string;
    tenant_id: string;
    device_info: string | null;
    refresh_hash: string;
  }): Promise<device_sessions> {
    return this.db.device_sessions.create({
      data,
    });
  }

  async findByRefreshHash(refreshHash: string): Promise<device_sessions | null> {
    return this.db.device_sessions.findFirst({
      where: {
        refresh_hash: refreshHash,
        revoked_at: null,
      },
      include: {
        users: true,
        tenants: true,
      },
    });
  }

  async revokeSession(id: string): Promise<void> {
    await this.db.device_sessions.update({
      where: { id },
      data: {
        revoked_at: new Date(),
      },
    });
  }

  async revokeAllUserSessions(userId: string): Promise<void> {
    await this.db.device_sessions.updateMany({
      where: {
        user_id: userId,
        revoked_at: null,
      },
      data: {
        revoked_at: new Date(),
      },
    });
  }
}
