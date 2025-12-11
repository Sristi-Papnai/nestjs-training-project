import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class UpdateApiKeyDto {
  @ApiProperty({
    description: 'Whether the API key is active',
    example: true,
  })
  @IsBoolean()
  active!: boolean;
}
