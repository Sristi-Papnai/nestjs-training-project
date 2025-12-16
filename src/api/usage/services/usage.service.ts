import { Injectable, BadRequestException } from '@nestjs/common';
import { UsageRepository } from '../repositories/usage.repository';
import { DailyUsageResponseDto, DailyUsageItemDto } from '../dto/daily-usage-response.dto';
import { MonthlyUsageResponseDto, MonthlyUsageItemDto } from '../dto/monthly-usage-response.dto';

@Injectable()
export class UsageService {
  constructor(private readonly usageRepository: UsageRepository) {}

  async getDailyUsage(tenantId: string, from: string, to: string): Promise<DailyUsageResponseDto> {
    // Validate date format
    const fromDate = this.parseDate(from);
    const toDate = this.parseDate(to);

    if (fromDate > toDate) {
      throw new BadRequestException('From date must be before or equal to to date');
    }

    const usageRecords = await this.usageRepository.findDailyUsage(tenantId, fromDate, toDate);

    const items: DailyUsageItemDto[] = usageRecords.map(record => {
      const dayStr = record.day.toISOString().split('T')[0];
      if (!dayStr) {
        throw new Error('Invalid date format');
      }
      return {
        day: dayStr,
        apiCount: record.api_count,
        eventCount: record.event_count,
        webhookDeliveries: record.webhook_deliveries,
      };
    });

    return { items };
  }

  async getMonthlyUsage(
    tenantId: string,
    from: string,
    to: string
  ): Promise<MonthlyUsageResponseDto> {
    // Validate month format (YYYY-MM)
    this.validateMonthFormat(from);
    this.validateMonthFormat(to);

    if (from > to) {
      throw new BadRequestException('From month must be before or equal to to month');
    }

    const usageRecords = await this.usageRepository.findMonthlyUsageByRange(tenantId, from, to);

    const items: MonthlyUsageItemDto[] = usageRecords.map(record => ({
      month: record.month_year,
      apiCount: record.api_count,
      eventCount: record.event_count,
      webhookDeliveries: record.webhook_deliveries,
      softLimitTriggered: record.soft_limit_triggered,
      hardLimitTriggered: record.hard_limit_triggered,
    }));

    return { items };
  }

  private parseDate(dateString: string): Date {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      throw new BadRequestException(`Invalid date format: ${dateString}. Expected YYYY-MM-DD`);
    }
    return date;
  }

  private validateMonthFormat(monthString: string): void {
    const monthRegex = /^\d{4}-\d{2}$/;
    if (!monthRegex.test(monthString)) {
      throw new BadRequestException(`Invalid month format: ${monthString}. Expected YYYY-MM`);
    }

    const parts = monthString.split('-');
    const month = parts[1] ? Number(parts[1]) : undefined;
    if (!month || month < 1 || month > 12) {
      throw new BadRequestException(`Invalid month: ${month}. Must be between 01 and 12`);
    }
  }
}
