import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUrl, IsNotEmpty } from 'class-validator';

export class CreateWebhookEndpointDto {
  @ApiProperty({
    example: 'https://example.com/webhooks',
    description: 'Webhook endpoint URL',
  })
  @IsString()
  @IsUrl({ require_tld: false })
  @IsNotEmpty()
  url!: string;

  @ApiProperty({
    example: 'secret-key-123',
    description: 'Secret key for webhook signature verification',
  })
  @IsString()
  @IsNotEmpty()
  secret!: string;
}
