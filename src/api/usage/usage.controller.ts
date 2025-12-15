import { Controller, Get, Query, UseGuards, Req } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { UsageService } from './services/usage.service';
import { DailyUsageResponseDto } from './dto/daily-usage-response.dto';
import { MonthlyUsageResponseDto } from './dto/monthly-usage-response.dto';
import { JwtAuthGuard } from '../../api/auth/guards/jwt-auth.guard';
import { AuthenticatedRequest } from '../../api/auth/guards/jwt-auth.guard';

@Controller({ path: 'usage', version: '1' })
@ApiTags('Usage')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth('access-token')
export class UsageController {
  constructor(private readonly usageService: UsageService) {}

  @Get('daily')
  @ApiOperation({ summary: 'Get daily usage data' })
  @ApiQuery({
    name: 'from',
    description: 'Start date in YYYY-MM-DD format',
    example: '2025-11-01',
    required: true,
  })
  @ApiQuery({
    name: 'to',
    description: 'End date in YYYY-MM-DD format',
    example: '2025-11-30',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Daily usage data retrieved successfully',
    type: DailyUsageResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request (invalid date format)',
  })
  async getDailyUsage(
    @Query('from') from: string,
    @Query('to') to: string,
    @Req() req: AuthenticatedRequest
  ): Promise<DailyUsageResponseDto> {
    if (!req.user) {
      throw new Error('User not authenticated');
    }
    return this.usageService.getDailyUsage(req.user.tenantId, from, to);
  }

  @Get('monthly')
  @ApiOperation({ summary: 'Get monthly usage data' })
  @ApiQuery({
    name: 'from',
    description: 'Start month in YYYY-MM format',
    example: '2025-11',
    required: true,
  })
  @ApiQuery({
    name: 'to',
    description: 'End month in YYYY-MM format',
    example: '2025-11',
    required: true,
  })
  @ApiResponse({
    status: 200,
    description: 'Monthly usage data retrieved successfully',
    type: MonthlyUsageResponseDto,
  })
  @ApiResponse({
    status: 400,
    description: 'Bad request (invalid month format)',
  })
  async getMonthlyUsage(
    @Query('from') from: string,
    @Query('to') to: string,
    @Req() req: AuthenticatedRequest
  ): Promise<MonthlyUsageResponseDto> {
    if (!req.user) {
      throw new Error('User not authenticated');
    }
    return this.usageService.getMonthlyUsage(req.user.tenantId, from, to);
  }
}
