import { ApiResponse } from '@common/dto/api-response';
import { Controller, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PlansService } from './services/plans.service';
import { PlanDto } from './dto/plan.dto';

@Controller({ path: 'plans', version: '1' })
@ApiTags('Plans')
export class PlansController {
  constructor(private readonly plansService: PlansService) {}

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get all available plans' })
  @ApiOkResponse({
    description: 'List of all available plans',
    type: PlanDto,
    isArray: true,
  })
  async findAll(): Promise<ApiResponse<PlanDto[]>> {
    const plans = await this.plansService.findAll();

    return {
      statusCode: HttpStatus.OK,
      status: 'Success',
      message: 'Plans retrieved successfully',
      data: plans,
    };
  }
}
