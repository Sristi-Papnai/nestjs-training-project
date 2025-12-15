import {
  Injectable,
  Logger,
  BadRequestException,
  HttpException,
  HttpStatus,
  UnauthorizedException,
} from '@nestjs/common';
import { ApiKeysService } from '../../api-keys/services/api-keys.service';
import { ApiKeysRepository } from '../../api-keys/repositories/api-keys.repository';
import { TenantsRepository } from '../../tenants/repositories/tenants.repository';
import { UsageRepository } from '../../usage/repositories/usage.repository';
import { IngestRequestDto } from '../dto/ingest-request.dto';
import { UsageIngestQueue } from '../../../background/queue/usage-ingest/usage-ingest.queue';
import { HashingService } from '@common/hashing/hashing.service';
import * as crypto from 'crypto';

@Injectable()
export class IngestionService {
  private readonly logger = new Logger(IngestionService.name);

  constructor(
    private readonly apiKeysService: ApiKeysService,
    private readonly apiKeysRepository: ApiKeysRepository,
    private readonly tenantsRepository: TenantsRepository,
    private readonly usageRepository: UsageRepository,
    private readonly usageIngestQueue: UsageIngestQueue,
    private readonly hashingService: HashingService
  ) {}

  /**
   * Verify HMAC signature
   * @param secret - The API key secret
   * @param rawBody - The raw request body as string
   * @param signature - The HMAC signature from header
   * @returns true if signature is valid
   */
  private verifySignature(secret: string, rawBody: string, signature: string): boolean {
    const expectedSignature = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');

    // Use constant-time comparison to prevent timing attacks
    return crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(signature));
  }

  /**
   * Check if hard limit is already triggered for the tenant's current month
   */
  private async checkHardLimit(tenantId: string): Promise<boolean> {
    const tenant = await this.tenantsRepository.findById(tenantId);
    if (!tenant || !tenant.plans) {
      return false;
    }

    const monthlyUsage = await this.usageRepository.getCurrentMonthUsage(tenantId);
    if (!monthlyUsage) {
      return false;
    }

    const plan = tenant.plans;
    const { api_count, event_count, webhook_deliveries } = monthlyUsage;

    // Check if any metric has exceeded hard limit
    return (
      api_count >= plan.api_limit ||
      event_count >= plan.event_limit ||
      webhook_deliveries >= plan.webhook_limit
    );
  }

  /**
   * Check if a string is a valid UUID
   */
  // private isValidUUID(str: string): boolean {
  //   const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  //   return uuidRegex.test(str);
  // }

  /**
   * Extract API key from header and verify it
   * Supports both API key ID (UUID) or full API key secret (prefix_sk_live_xxxxx)
   * If full secret is provided, also verifies it matches the stored hash
   */
  private async verifyApiKey(
    apiKeyHeader: string
  ): Promise<{ id: string; tenantId: string; secret: string | null } | null> {
    try {
      let apiKey: any = null;

      console.log('verifyApiKey');

      // Check if the header is a valid UUID before trying findById
      // This prevents Prisma from trying to parse a full API key as a UUID
      // const isUUID = this.isValidUUID(apiKeyHeader);

      // if (isUUID) {
      console.log('isUUId apiKeyHeader');
      console.log(apiKeyHeader);
      console.log('apiKeyHeader end ');
      // Try to find by ID first (if it's a UUID)
      apiKey = await this.apiKeysRepository.findById(apiKeyHeader);
      console.log('apikey');
      console.log(apiKey);
      // }

      // If not found by ID (or not a UUID), try to extract prefix and find by prefix
      if (!apiKey) {
        // Extract prefix from full key format: prefix_sk_live_xxxxx
        const prefixMatch = apiKeyHeader.match(/^([a-z0-9]{6})_/);
        if (prefixMatch && prefixMatch[1]) {
          const prefix = prefixMatch[1];
          apiKey = await this.apiKeysRepository.findByPrefix(prefix);

          // If found by prefix, verify the full secret matches the stored hash
          if (apiKey && apiKeyHeader.includes('_sk_live_')) {
            const isValid = await this.hashingService.compare(apiKeyHeader, apiKey.secret_hash);
            if (!isValid) {
              return null; // Secret doesn't match
            }
          }
        }
      }

      if (!apiKey || !apiKey.active) {
        return null;
      }

      // If header is the full secret, return it for HMAC verification
      const isFullSecret = apiKeyHeader.includes('_sk_live_');
      const secret = isFullSecret ? apiKeyHeader : null;

      return {
        id: apiKey.id,
        tenantId: apiKey.tenant_id,
        secret,
      };
    } catch (error) {
      const prismaError = error as any;
      this.logger.error(`Error verifying API key: ${prismaError.message}`, prismaError.stack);
      // Log Prisma error code and meta for debugging
      if (prismaError.code) {
        this.logger.error(
          `Prisma Error Code: ${prismaError.code}, Meta: ${JSON.stringify(prismaError.meta)}`
        );
      }
      throw error;
    }
  }

  /**
   * Process ingestion request
   */
  async ingest(
    apiKeyHeader: string,
    signatureHeader: string | undefined,
    idempotencyKey: string | undefined,
    body: IngestRequestDto,
    rawBody: string
  ): Promise<void> {
    // 1. Verify API key
    const apiKeyInfo = await this.verifyApiKey(apiKeyHeader);
    if (!apiKeyInfo) {
      throw new UnauthorizedException('Invalid or inactive API key');
    }

    // 2. Verify signature if provided
    if (signatureHeader && apiKeyInfo.secret) {
      const isValidSignature = this.verifySignature(apiKeyInfo.secret, rawBody, signatureHeader);
      if (!isValidSignature) {
        throw new UnauthorizedException('Invalid signature');
      }
    } else if (signatureHeader && !apiKeyInfo.secret) {
      // Signature provided but we don't have the secret (only ID was sent)
      throw new BadRequestException(
        'Signature verification requires full API key secret in X-API-Key header'
      );
    }

    // 3. Check hard limit
    const hardLimitTriggered = await this.checkHardLimit(apiKeyInfo.tenantId);
    if (hardLimitTriggered) {
      throw new HttpException(
        'Hard limit already triggered for this tenant/month',
        HttpStatus.TOO_MANY_REQUESTS
      );
    }

    // 4. Enqueue usage-ingest job
    await this.usageIngestQueue.addUsageIngestJob({
      tenantId: apiKeyInfo.tenantId,
      apiKeyId: apiKeyInfo.id,
      ...(idempotencyKey && { idempotencyKey }),
      type: body.type,
      count: body.count,
      timestamp: body.timestamp,
    });

    // 5. Update last used timestamp
    await this.apiKeysService.updateLastUsed(apiKeyInfo.id);

    this.logger.debug(
      `Ingestion request enqueued for tenant ${apiKeyInfo.tenantId}, type: ${body.type}, count: ${body.count}`
    );
  }
}
