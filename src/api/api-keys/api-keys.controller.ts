import { ApiResponse } from '@common/dto/api-response';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard, AuthenticatedRequest } from '../auth/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '@common/guards/roles.guard';
import { ApiKeysService } from './services/api-keys.service';
import { CreateApiKeyDto } from './dto/create-api-key.dto';
import { UpdateApiKeyDto } from './dto/update-api-key.dto';
import { ApiKeyResponseDto } from './dto/api-key-response.dto';

@Controller({ path: 'api-keys', version: '1' })
@ApiTags('API Keys')
@UseGuards(JwtAuthGuard)
export class ApiKeysController {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  @Post()
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new API key (ADMIN+)' })
  @ApiCreatedResponse({
    description: 'API key created successfully',
    type: ApiKeyResponseDto,
  })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden - Only ADMIN+ can create API keys' })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  async create(
    @Body() createDto: CreateApiKeyDto,
    @Req() req: AuthenticatedRequest
  ): Promise<ApiResponse<ApiKeyResponseDto>> {
    if (!req.user) {
      throw new Error('User not found in request');
    }

    const apiKey = await this.apiKeysService.create(req.user.tenantId, createDto);

    return {
      statusCode: HttpStatus.CREATED,
      status: 'Success',
      message:
        'API key created successfully. Store the secret securely - it will not be shown again.',
      data: apiKey,
    };
  }

  @Get()
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get all API keys for current tenant' })
  @ApiOkResponse({
    description: 'List of API keys retrieved successfully',
    type: ApiKeyResponseDto,
    isArray: true,
  })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  async findAll(@Req() req: AuthenticatedRequest): Promise<ApiResponse<ApiKeyResponseDto[]>> {
    if (!req.user) {
      throw new Error('User not found in request');
    }

    const apiKeys = await this.apiKeysService.findAll(req.user.tenantId);

    return {
      statusCode: HttpStatus.OK,
      status: 'Success',
      message: 'API keys retrieved successfully',
      data: apiKeys,
    };
  }

  @Get(':id')
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get API key by ID' })
  @ApiOkResponse({
    description: 'API key retrieved successfully',
    type: ApiKeyResponseDto,
  })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiNotFoundResponse({ description: 'API key not found' })
  async findOne(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest
  ): Promise<ApiResponse<ApiKeyResponseDto>> {
    if (!req.user) {
      throw new Error('User not found in request');
    }

    const apiKey = await this.apiKeysService.findOne(id, req.user.tenantId);

    return {
      statusCode: HttpStatus.OK,
      status: 'Success',
      message: 'API key retrieved successfully',
      data: apiKey,
    };
  }

  @Patch(':id')
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Update API key (ADMIN+)' })
  @ApiOkResponse({
    description: 'API key updated successfully',
    type: ApiKeyResponseDto,
  })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden - Only ADMIN+ can update API keys' })
  @ApiNotFoundResponse({ description: 'API key not found' })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  async update(
    @Param('id') id: string,
    @Body() updateDto: UpdateApiKeyDto,
    @Req() req: AuthenticatedRequest
  ): Promise<ApiResponse<ApiKeyResponseDto>> {
    if (!req.user) {
      throw new Error('User not found in request');
    }

    const apiKey = await this.apiKeysService.update(id, req.user.tenantId, updateDto);

    return {
      statusCode: HttpStatus.OK,
      status: 'Success',
      message: 'API key updated successfully',
      data: apiKey,
    };
  }

  @Delete(':id')
  @ApiBearerAuth('access-token')
  @UseGuards(RolesGuard)
  @Roles('OWNER', 'ADMIN')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Delete API key (ADMIN+)' })
  @ApiOkResponse({ description: 'API key deleted successfully' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiForbiddenResponse({ description: 'Forbidden - Only ADMIN+ can delete API keys' })
  @ApiNotFoundResponse({ description: 'API key not found' })
  async remove(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest
  ): Promise<ApiResponse<null>> {
    if (!req.user) {
      throw new Error('User not found in request');
    }

    await this.apiKeysService.remove(id, req.user.tenantId);

    return {
      statusCode: HttpStatus.OK,
      status: 'Success',
      message: 'API key deleted successfully',
      data: null,
    };
  }
}
