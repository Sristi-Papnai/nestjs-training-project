import { RouteNames } from '@common/route-names';
import { EnvConfig } from '@config/env.config';
import { Controller, Get, HttpCode, HttpStatus, Post, Query, Res } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiExcludeEndpoint, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { CronScheduler } from '@cron/cron.scheduler';

@Controller({ path: RouteNames.DEV_TOOLS, version: '1' })
@ApiTags('Dev Tools')
export class DevToolsController {
  private readonly jaegerUrl;
  private readonly grafanaUrl;
  private readonly appLogsUrl;
  private readonly apiDocsUrl;
  private readonly devDocsUrl;
  private readonly bullBoardUrl;
  private readonly systemHealthUrl;

  constructor(
    private readonly configService: ConfigService<EnvConfig>,
    private readonly cronScheduler: CronScheduler
  ) {
    this.grafanaUrl = this.configService.get('GRAFANA_URL') || 'http://localhost:3001';
    this.appLogsUrl = this.configService.get('APP_LOGS_URL') || 'https://localhost:3000';
    this.devDocsUrl = this.configService.get('DEV_DOCS_URL') || 'https://localhost:3100';
    this.systemHealthUrl = this.configService.get('SERVICES_HEALTH_URL') || '/v1/health/health-ui';
    this.jaegerUrl = this.configService.get('JAGER_URL') || 'http://localhost:16686';
    this.apiDocsUrl = `/${RouteNames.API_DOCS}`;
    this.bullBoardUrl = `/${RouteNames.QUEUES_UI}`;
  }

  @Get()
  @ApiExcludeEndpoint() // Exclude only this endpoint from Swagger (HTML rendering)
  showTools(@Res() res: Response) {
    const tools = [
      { name: 'Grafana', url: this.grafanaUrl, icon: 'grafana.png' },
      { name: 'Jaeger', url: this.jaegerUrl, icon: 'jaeger.png' },
      {
        name: 'Application Logs',
        url: this.appLogsUrl,
        icon: 'logs.png',
      },
      { name: 'System Health', url: this.systemHealthUrl, icon: 'health.png' },
      { name: 'Dev Docs', url: this.devDocsUrl, icon: 'docs.png' },
      { name: 'API Docs', url: this.apiDocsUrl, icon: 'swagger.png' },
      { name: 'Bull Board', url: this.bullBoardUrl, icon: 'bull.png' },
    ];

    res.render('dev-tools', {
      title: 'Dev Tools',
      tools,
      user: 'Developer',
    });
  }

  /**
   * Test endpoint to manually trigger the monthly billing rollover job
   * Only available in development mode
   */
  @Post('test/billing-rollover')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Manually trigger monthly billing rollover job (DEV ONLY)' })
  @ApiQuery({
    name: 'monthYear',
    required: false,
    description: 'Month and year in YYYY-MM format (defaults to current month)',
  })
  @ApiResponse({ status: 200, description: 'Billing rollover job triggered successfully' })
  @ApiResponse({ status: 403, description: 'Not available in production' })
  async testBillingRollover(@Query('monthYear') monthYear?: string) {
    // Only allow in development
    if (this.configService.get('NODE_ENV') === 'production') {
      throw new Error('This endpoint is not available in production');
    }

    // Use provided monthYear or calculate current month
    const targetMonthYear =
      monthYear ||
      (() => {
        const now = new Date();
        return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
      })();

    // Manually trigger the scheduled job
    await this.cronScheduler.scheduleMonthlyBillingRollover();

    return {
      success: true,
      message: 'Billing rollover job triggered successfully',
      monthYear: targetMonthYear,
      timestamp: new Date().toISOString(),
    };
  }
}
