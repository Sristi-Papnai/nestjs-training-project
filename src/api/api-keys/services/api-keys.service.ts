import { Injectable, NotFoundException } from '@nestjs/common';
import { ApiKeysRepository } from '../repositories/api-keys.repository';
import { CreateApiKeyDto } from '../dto/create-api-key.dto';
import { UpdateApiKeyDto } from '../dto/update-api-key.dto';
import { ApiKeyResponseDto } from '../dto/api-key-response.dto';
import { HashingService } from '@common/hashing/hashing.service';
import { v4 as uuidv4 } from 'uuid';
import * as crypto from 'crypto';
import { plainToInstance } from 'class-transformer';

@Injectable()
export class ApiKeysService {
  constructor(
    private readonly apiKeysRepository: ApiKeysRepository,
    private readonly hashingService: HashingService
  ) {}

  /**
   * Generate a secure API key
   * Format: {prefix}_{type}_{random}
   * Example: ab12cd_sk_live_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
   * Prefix is stored separately, full secret is shown only once
   */
  private generateApiKey(): { prefix: string; secret: string } {
    // Generate prefix (6 characters, alphanumeric lowercase for consistency)
    const prefixChars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let prefix = '';
    for (let i = 0; i < 6; i++) {
      prefix += prefixChars.charAt(Math.floor(Math.random() * prefixChars.length));
    }

    // Generate secret part (32 random bytes, base64url encoded)
    const secretBytes = crypto.randomBytes(32);
    const secretPart = secretBytes.toString('base64url').substring(0, 43); // 43 chars for base64url

    // Full secret: prefix_sk_live_secretPart
    const secret = `${prefix}_sk_live_${secretPart}`;

    return { prefix, secret };
  }

  async create(tenantId: string, createDto: CreateApiKeyDto): Promise<ApiKeyResponseDto> {
    const { prefix, secret } = this.generateApiKey();

    // Hash the secret before storing
    const secretHash = await this.hashingService.hash(secret);

    const apiKey = await this.apiKeysRepository.create({
      id: uuidv4(),
      tenant_id: tenantId,
      name: createDto.name,
      prefix,
      secret_hash: secretHash,
    });

    // Return with full secret (only shown once)
    return plainToInstance(ApiKeyResponseDto, {
      id: apiKey.id,
      name: apiKey.name,
      prefix: apiKey.prefix,
      secret, // Full secret only on creation
      active: apiKey.active,
      lastUsedAt: apiKey.last_used_at,
      // Note: created_at not in schema, but can be added via migration if needed
    });
  }

  async findAll(tenantId: string): Promise<ApiKeyResponseDto[]> {
    const apiKeys = await this.apiKeysRepository.findByTenantId(tenantId);

    // Return without secrets (masked)
    return apiKeys.map(key =>
      plainToInstance(ApiKeyResponseDto, {
        id: key.id,
        name: key.name,
        prefix: key.prefix,
        // secret is omitted - never return it after creation
        active: key.active,
        lastUsedAt: key.last_used_at,
        // Note: created_at not in schema
      })
    );
  }

  async findOne(id: string, tenantId: string): Promise<ApiKeyResponseDto> {
    const apiKey = await this.apiKeysRepository.findByIdAndTenantId(id, tenantId);

    if (!apiKey) {
      throw new NotFoundException('API key not found');
    }

    // Return without secret (masked)
    return plainToInstance(ApiKeyResponseDto, {
      id: apiKey.id,
      name: apiKey.name,
      prefix: apiKey.prefix,
      // secret is omitted
      active: apiKey.active,
      lastUsedAt: apiKey.last_used_at,
      // Note: created_at not in schema
    });
  }

  async update(
    id: string,
    tenantId: string,
    updateDto: UpdateApiKeyDto
  ): Promise<ApiKeyResponseDto> {
    const apiKey = await this.apiKeysRepository.findByIdAndTenantId(id, tenantId);

    if (!apiKey) {
      throw new NotFoundException('API key not found');
    }

    const updated = await this.apiKeysRepository.update(id, {
      active: updateDto.active,
    });

    return plainToInstance(ApiKeyResponseDto, {
      id: updated.id,
      name: updated.name,
      prefix: updated.prefix,
      active: updated.active,
      lastUsedAt: updated.last_used_at,
      // Note: created_at not in schema
    });
  }

  async remove(id: string, tenantId: string): Promise<void> {
    const apiKey = await this.apiKeysRepository.findByIdAndTenantId(id, tenantId);

    if (!apiKey) {
      throw new NotFoundException('API key not found');
    }

    await this.apiKeysRepository.delete(id);
  }

  /**
   * Verify API key (used by ingestion endpoint)
   * Returns the API key if valid, null otherwise
   */
  async verifyApiKey(apiKeyId: string): Promise<{ id: string; tenantId: string } | null> {
    const apiKey = await this.apiKeysRepository.findById(apiKeyId);

    if (!apiKey || !apiKey.active) {
      return null;
    }

    return {
      id: apiKey.id,
      tenantId: apiKey.tenant_id,
    };
  }

  /**
   * Update last used timestamp
   */
  async updateLastUsed(id: string): Promise<void> {
    await this.apiKeysRepository.update(id, {
      last_used_at: new Date(),
    });
  }
}
