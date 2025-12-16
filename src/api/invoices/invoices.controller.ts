import { ApiResponse } from '@common/dto/api-response';
import {
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOkResponse, ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { InvoicesService } from './services/invoices.service';
import { InvoiceResponseDto } from './dto/invoice-response.dto';
import { InvoiceListQueryDto } from './dto/invoice-list-query.dto';
import { InvoiceListResponseDto } from './dto/invoice-list-response.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard';

@Controller({ path: 'invoices', version: '1' })
@ApiTags('Invoices')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('access-token')
export class InvoicesController {
  constructor(private readonly invoicesService: InvoicesService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get paginated list of invoices' })
  @ApiQuery({ name: 'page', required: false, type: Number, description: 'Page number' })
  @ApiQuery({ name: 'size', required: false, type: Number, description: 'Page size' })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['DRAFT', 'FINALIZED', 'CLOSED'],
    description: 'Filter by invoice status',
  })
  @ApiQuery({
    name: 'monthYear',
    required: false,
    type: String,
    description: 'Filter by month and year (YYYY-MM format)',
  })
  @ApiOkResponse({
    description: 'List of invoices retrieved successfully',
    type: InvoiceListResponseDto,
  })
  async findAll(
    @Query() query: InvoiceListQueryDto,
    @Req() req: AuthenticatedRequest
  ): Promise<ApiResponse<InvoiceListResponseDto>> {
    if (!req.user) {
      throw new Error('User not authenticated');
    }

    const result = await this.invoicesService.findAll(req.user.tenantId, query);

    return {
      statusCode: HttpStatus.OK,
      status: 'Success',
      message: 'Invoices retrieved successfully',
      data: result,
    };
  }

  @Get(':id')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get invoice by ID' })
  @ApiOkResponse({
    description: 'Invoice retrieved successfully',
    type: InvoiceResponseDto,
  })
  async findById(
    @Param('id') id: string,
    @Req() req: AuthenticatedRequest
  ): Promise<ApiResponse<InvoiceResponseDto>> {
    if (!req.user) {
      throw new Error('User not authenticated');
    }

    const invoice = await this.invoicesService.findById(id, req.user.tenantId);

    return {
      statusCode: HttpStatus.OK,
      status: 'Success',
      message: 'Invoice retrieved successfully',
      data: invoice,
    };
  }
}
