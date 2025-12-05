import { ApiProperty } from '@nestjs/swagger';

export class UserDto {
  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  id!: string;

  @ApiProperty({ example: '123e4567-e89b-12d3-a456-426614174000' })
  tenantId!: string;

  @ApiProperty({ example: 'OWNER' })
  role!: string;

  @ApiProperty({ example: 'user@example.com' })
  email!: string;
}

export class AuthResponseDto {
  @ApiProperty({ type: UserDto })
  user!: UserDto;

  @ApiProperty({ example: 'csrf-token-here' })
  csrfToken?: string;

  @ApiProperty({ example: 'access-token-here' })
  accessToken?: string;
}

export class AuthResponseWithTokensDto extends AuthResponseDto {
  @ApiProperty({ example: 'session-id-here' })
  sessionId?: string;
}
