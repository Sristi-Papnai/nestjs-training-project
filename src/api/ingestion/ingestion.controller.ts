import {
  Controller,
  Post,
  Body,
  Headers,
  HttpCode,
  HttpStatus,
  HttpException,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiHeader } from '@nestjs/swagger';
import { IngestionService } from './services/ingestion.service';
import { IngestRequestDto } from './dto/ingest-request.dto';

@Controller({ path: 'ingest', version: '1' })
@ApiTags('Ingestion')
export class IngestionController {
  constructor(private readonly ingestionService: IngestionService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({ summary: 'Ingest usage data' })
  @ApiHeader({
    name: 'x-api-key',
    description: 'API Key ID or full API key secret',
    required: true,
  })
  @ApiHeader({
    name: 'x-signature',
    description: 'HMAC SHA256 signature of the request body',
    required: false,
  })
  @ApiHeader({
    name: 'idempotency-key',
    description: 'UUID for idempotency (optional)',
    required: false,
  })
  @ApiResponse({
    status: 202,
    description: 'Request accepted and enqueued',
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request (invalid body or missing signature when required)',
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized (invalid API key or signature)',
  })
  @ApiResponse({
    status: 429,
    description: 'Too many requests (hard limit already triggered)',
  })
  async ingest(
    @Body() body: IngestRequestDto,
    @Headers('x-api-key') apiKeyHeader: string | string[],
    @Headers('x-signature') signatureHeader: string | string[] | undefined,
    @Headers('idempotency-key') idempotencyKey: string | string[] | undefined
  ): Promise<{ message: string }> {
    console.log('ingestion controller called');
    console.log(apiKeyHeader);
    // Handle duplicate headers (when Swagger sends the same header twice, it becomes comma-separated or array)
    // Take the first value if it's an array or comma-separated string
    const extractFirstValue = (value: string | string[] | undefined): string | undefined => {
      if (!value) return undefined;
      if (Array.isArray(value)) {
        const first = value[0];
        return first ? first : undefined;
      }
      if (typeof value === 'string') {
        const parts = value.split(',');
        const firstPart = parts[0];
        return firstPart !== undefined ? firstPart.trim() : value;
      }
      return undefined;
    };

    const apiKeyValue = extractFirstValue(apiKeyHeader);
    if (!apiKeyValue) {
      throw new HttpException('API key is required', HttpStatus.BAD_REQUEST);
    }
    const apiKey = apiKeyValue;

    const signature = extractFirstValue(signatureHeader);
    const idempotency = extractFirstValue(idempotencyKey);

    // Get raw body for HMAC verification
    // Note: In production, you might want to use raw-body middleware to capture exact bytes
    // For now, we'll use JSON.stringify which should work if client sends valid JSON
    const rawBody = JSON.stringify(body);

    await this.ingestionService.ingest(apiKey, signature, idempotency, body, rawBody);

    return { message: 'Request accepted' };
  }
}
