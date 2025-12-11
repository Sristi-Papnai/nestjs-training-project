import { ApiResponse } from '@common/dto/api-response';
import { Body, Controller, Get, HttpCode, HttpStatus, Patch, Req, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard, AuthenticatedRequest } from '../auth/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '@common/guards/roles.guard';
import { TenantsService } from './services/tenants.service';
import { TenantCurrentDto } from './dto/tenant-current.dto';
import { UpdateTenantPlanDto } from './dto/update-tenant-plan.dto';

@Controller({ path: 'tenants', version: '1' })
@ApiTags('Tenants')
@UseGuards(JwtAuthGuard)
export class TenantsController {
  constructor(private readonly tenantsService: TenantsService) {}

  @Get('current')
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get current tenant information' })
  @ApiOkResponse({
    description: 'Tenant information retrieved successfully',
    type: TenantCurrentDto,
  })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiNotFoundResponse({ description: 'Tenant not found' })
  async getCurrent(@Req() req: AuthenticatedRequest): Promise<ApiResponse<TenantCurrentDto>> {
    if (!req.user) {
      throw new Error('User not found in request');
    }

    const tenant = await this.tenantsService.getCurrentTenant(req.user.tenantId);

    return {
      statusCode: HttpStatus.OK,
      status: 'Success',
      message: 'Tenant information retrieved successfully',
      data: tenant,
    };
  }

  @Patch('plan')
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles('OWNER')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update tenant plan (OWNER only)' })
  @ApiOkResponse({ description: 'Tenant plan updated successfully', type: TenantCurrentDto })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden - Only OWNER can change plan' })
  @ApiNotFoundResponse({ description: 'Plan or tenant not found' })
  @ApiBadRequestResponse({
    description: 'Bad Request - Cannot downgrade: current usage exceeds new plan limits',
  })
  async updatePlan(
    @Body() updateDto: UpdateTenantPlanDto,
    @Req() req: AuthenticatedRequest
  ): Promise<ApiResponse<TenantCurrentDto>> {
    if (!req.user) {
      throw new Error('User not found in request');
    }

    const tenant = await this.tenantsService.updateTenantPlan(req.user.tenantId, updateDto);

    return {
      statusCode: HttpStatus.OK,
      status: 'Success',
      message: 'Tenant plan updated successfully',
      data: tenant,
    };
  }
}
