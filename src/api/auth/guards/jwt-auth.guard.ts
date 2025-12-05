import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthJwtService } from '../services/jwt.service';
import { Request } from 'express';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    tenantId: string;
    role: string;
    sessionId?: string;
  };
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: AuthJwtService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    /** 1) Check cookie first */
    const cookieToken = request.cookies?.['sid'];
    if (cookieToken) {
      try {
        const payload = this.jwtService.verifyAccessToken(cookieToken);
        request.user = {
          id: payload.sub,
          email: payload.email,
          tenantId: payload.tenantId,
          role: payload.role,
          ...(payload.sessionId ? { sessionId: payload.sessionId } : {}),
        };
        return true;
      } catch {
        throw new UnauthorizedException('Invalid or expired token');
      }
    }

    /** 2) Fallback: check Authorization header */
    const authHeader = request.headers['authorization'] || request.headers['Authorization'];

    const token =
      typeof authHeader === 'string' && authHeader.startsWith('Bearer ')
        ? authHeader.slice(7).trim()
        : typeof authHeader === 'string'
          ? authHeader.trim()
          : null;

    if (!token) {
      throw new UnauthorizedException('No token provided');
    }

    try {
      const payload = this.jwtService.verifyAccessToken(token);
      request.user = {
        id: payload.sub,
        email: payload.email,
        tenantId: payload.tenantId,
        role: payload.role,
        ...(payload.sessionId ? { sessionId: payload.sessionId } : {}),
      };
      return true;
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
  }
}
