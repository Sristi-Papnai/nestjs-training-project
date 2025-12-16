import { ApiResponse } from '@common/dto/api-response';
import {
  Controller,
  Get,
  Post,
  Delete,
  HttpCode,
  HttpStatus,
  Param,
  Query,
  Req,
  UseGuards,
  Body,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiCreatedResponse,
  ApiNoContentResponse,
} from '@nestjs/swagger';
import { WebhooksService } from './services/webhooks.service';
import { CreateWebhookEndpointDto } from './dto/create-webhook-endpoint.dto';
import { WebhookEndpointResponseDto } from './dto/webhook-endpoint-response.dto';
import { WebhookDeliveryResponseDto } from './dto/webhook-delivery-response.dto';
import { WebhookDeliveriesQueryDto } from './dto/webhook-deliveries-query.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard';

@Controller({ path: 'webhooks', version: '1' })
@ApiTags('Webhooks')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('access-token')
export class WebhooksController {
  constructor(private readonly webhooksService: WebhooksService) {}

  @Post('endpoints')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new webhook endpoint' })
  @ApiCreatedResponse({
    description: 'Webhook endpoint created successfully',
    type: WebhookEndpointResponseDto,
  })
  async createEndpoint(
    @Body() dto: CreateWebhookEndpointDto,
    @Req() req: AuthenticatedRequest
  ): Promise<ApiResponse<WebhookEndpointResponseDto>> {
    if (!req.user) {
      throw new Error('User not authenticated');
    }

    const endpoint = await this.webhooksService.createEndpoint(req.user.tenantId, dto);

    return {
      statusCode: HttpStatus.CREATED,
      status: 'Success',
      message: 'Webhook endpoint created successfully',
      data: endpoint,
    };
  }

  @Get('endpoints')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get all webhook endpoints' })
  @ApiOkResponse({
    description: 'Webhook endpoints retrieved successfully',
    type: WebhookEndpointResponseDto,
    isArray: true,
  })
  async findEndpoints(
    @Req() req: AuthenticatedRequest
  ): Promise<ApiResponse<WebhookEndpointResponseDto[]>> {
    if (!req.user) {
      throw new Error('User not authenticated');
    }

    const endpoints = await this.webhooksService.findEndpoints(req.user.tenantId);

    return {
      statusCode: HttpStatus.OK,
      status: 'Success',
      message: 'Webhook endpoints retrieved successfully',
      data: endpoints,
    };
  }

  @Delete('endpoints/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a webhook endpoint' })
  @ApiNoContentResponse({ description: 'Webhook endpoint deleted successfully' })
  async deleteEndpoint(@Param('id') id: string, @Req() req: AuthenticatedRequest): Promise<void> {
    if (!req.user) {
      throw new Error('User not authenticated');
    }

    await this.webhooksService.deleteEndpoint(id, req.user.tenantId);
  }

  @Get('deliveries')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get webhook delivery history' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['PENDING', 'SUCCESS', 'FAILED'],
    description: 'Filter by delivery status',
  })
  @ApiQuery({
    name: 'eventType',
    required: false,
    enum: ['quota.soft_exceeded', 'quota.hard_exceeded', 'invoice.generated'],
    description: 'Filter by event type',
  })
  @ApiQuery({
    name: 'limit',
    required: false,
    type: Number,
    description: 'Number of deliveries to return (default: 50)',
  })
  @ApiOkResponse({
    description: 'Webhook deliveries retrieved successfully',
    type: WebhookDeliveryResponseDto,
    isArray: true,
  })
  async findDeliveries(
    @Query() query: WebhookDeliveriesQueryDto,
    @Req() req: AuthenticatedRequest
  ): Promise<ApiResponse<WebhookDeliveryResponseDto[]>> {
    if (!req.user) {
      throw new Error('User not authenticated');
    }

    const deliveries = await this.webhooksService.findDeliveries(req.user.tenantId, query);

    return {
      statusCode: HttpStatus.OK,
      status: 'Success',
      message: 'Webhook deliveries retrieved successfully',
      data: deliveries,
    };
  }
}
