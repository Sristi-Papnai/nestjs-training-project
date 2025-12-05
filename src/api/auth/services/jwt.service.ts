import { EnvConfig } from '@config/env.config';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';

export interface TokenPayload {
  sub: string;
  email: string;
  tenantId: string;
  role: string;
  sessionId?: string;
}

@Injectable()
export class AuthJwtService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<EnvConfig>
  ) {}

  generateAccessToken(payload: TokenPayload): string {
    const secret = this.configService.get<string>('JWT_SECRET')!;
    const expiresIn = this.configService.get<string>('JWT_EXPIRATION_TIME')!;

    return this.jwtService.sign(payload, {
      secret,
      expiresIn,
    });
  }

  generateRefreshToken(payload: TokenPayload): string {
    const secret = this.configService.get<string>('JWT_REFRESH_SECRET')!;
    const expiresIn = this.configService.get<string>('JWT_REFRESH_EXPIRATION_TIME')!;

    return this.jwtService.sign(payload, {
      secret,
      expiresIn,
    });
  }

  verifyAccessToken(token: string): TokenPayload {
    try {
      const secret = this.configService.get<string>('JWT_SECRET')!;
      return this.jwtService.verify<TokenPayload>(token, { secret });
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired access token');
    }
  }

  verifyRefreshToken(token: string): TokenPayload {
    try {
      const secret = this.configService.get<string>('JWT_REFRESH_SECRET')!;
      return this.jwtService.verify<TokenPayload>(token, { secret });
    } catch (error) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  extractTokenFromHeader(authHeader: string | undefined): string | null {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return null;
    }
    return authHeader.substring(7);
  }

  generateCSRFToken(): string {
    const secret = this.configService.get<string>('JWT_SECRET')!;
    return this.jwtService.sign(
      { csrf: true, timestamp: Date.now() },
      {
        secret,
        expiresIn: '1h',
      }
    );
  }
}
