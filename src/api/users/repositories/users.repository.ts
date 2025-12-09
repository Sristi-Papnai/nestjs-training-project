import { DBService } from '@db/db.service';
import { Injectable } from '@nestjs/common';
import { users } from '@prisma/client';

@Injectable()
export class UsersRepository {
  constructor(private readonly db: DBService) {}

  async create(data: {
    id: string;
    tenant_id: string;
    email: string;
    password_hash: string;
    role: string;
  }): Promise<users> {
    return this.db.users.create({
      data,
      include: {
        tenants: true,
      },
    });
  }

  async findByEmail(email: string): Promise<users | null> {
    return this.db.users.findUnique({
      where: { email },
      include: {
        tenants: true,
      },
    });
  }

  async findById(id: string): Promise<users | null> {
    return this.db.users.findUnique({
      where: { id },
      include: {
        tenants: true,
      },
    });
  }
}
