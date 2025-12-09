import { HashingService } from '@common/hashing/hashing.service';
import {
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { LoginDto } from '../dto/login.dto';
import { SignupDto } from '../dto/signup.dto';
import { AuthResponseWithTokensDto } from '../dto/auth-response.dto';
import { DeviceSessionsRepository } from '../repositories/device-sessions.repository';
import { PlansRepository } from '../../plans/repositories/plans.repository';
import { TenantsRepository } from '../../tenants/repositories/tenants.repository';
import { UsersRepository } from '../../users/repositories/users.repository';
import { AuthJwtService } from './jwt.service';
import * as crypto from 'crypto';
import { MeResponseDto } from '../dto/me-response.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly tenantsRepository: TenantsRepository,
    private readonly plansRepository: PlansRepository,
    private readonly deviceSessionsRepository: DeviceSessionsRepository,
    private readonly hashingService: HashingService,
    private readonly jwtService: AuthJwtService
  ) {}

  async signup(signupDto: SignupDto, deviceInfo?: string): Promise<AuthResponseWithTokensDto> {
    // Check if user already exists
    const existingUser = await this.usersRepository.findByEmail(signupDto.email);
    if (existingUser) {
      throw new ConflictException('User with this email already exists');
    }

    // Get default plan (STARTUP)
    const defaultPlan = await this.plansRepository.findDefaultPlan();
    if (!defaultPlan) {
      throw new NotFoundException('Default plan (STARTUP) not found');
    }

    // Create tenant and user in a transaction-like operation
    const tenantId = uuidv4();
    const userId = uuidv4();

    // Create tenant
    const tenant = await this.tenantsRepository.create({
      id: tenantId,
      name: signupDto.tenantName,
      plan_code: defaultPlan.code,
    });

    // Hash password
    const passwordHash = await this.hashingService.hash(signupDto.password);

    // Create user with OWNER role
    const user = await this.usersRepository.create({
      id: userId,
      tenant_id: tenant.id,
      email: signupDto.email,
      password_hash: passwordHash,
      role: 'OWNER',
    });

    // Create device session
    const sessionId = uuidv4();
    const refreshHash = this.generateRefreshHash(sessionId, user.id);
    const deviceSession = await this.deviceSessionsRepository.create({
      id: sessionId,
      user_id: user.id,
      tenant_id: tenant.id,
      device_info: deviceInfo || null,
      refresh_hash: refreshHash,
    });

    const csrfToken = this.jwtService.generateCSRFToken();

    return {
      user: {
        id: user.id,
        tenantId: user.tenant_id,
        role: user.role,
        email: user.email,
      },
      csrfToken,
      sessionId: deviceSession.id,
    };
  }

  async login(loginDto: LoginDto, deviceInfo?: string): Promise<AuthResponseWithTokensDto> {
    // Find user by email
    const user = await this.usersRepository.findByEmail(loginDto.email);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Check if user has password
    if (!user.password_hash) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Verify password
    const isPasswordValid = await this.hashingService.compare(
      loginDto.password,
      user.password_hash
    );
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    // Create device session
    const sessionId = uuidv4();
    const refreshHash = this.generateRefreshHash(sessionId, user.id);
    const deviceSession = await this.deviceSessionsRepository.create({
      id: sessionId,
      user_id: user.id,
      tenant_id: user.tenant_id,
      device_info: deviceInfo || null,
      refresh_hash: refreshHash,
    });

    const csrfToken = this.jwtService.generateCSRFToken();

    return {
      user: {
        id: user.id,
        tenantId: user.tenant_id,
        role: user.role,
        email: user.email,
      },
      csrfToken,
      sessionId: deviceSession.id,
    };
  }

  async refresh(refreshToken: string): Promise<AuthResponseWithTokensDto> {
    // Verify refresh token
    const payload = this.jwtService.verifyRefreshToken(refreshToken);

    // Find session by refresh hash
    const refreshHash = this.generateRefreshHash(payload.sessionId!, payload.sub);
    const deviceSession = await this.deviceSessionsRepository.findByRefreshHash(refreshHash);

    if (!deviceSession || deviceSession.revoked_at) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Find user
    const user = await this.usersRepository.findById(payload.sub);
    if (!user) {
      throw new UnauthorizedException('User not found');
    }

    const csrfToken = this.jwtService.generateCSRFToken();

    return {
      user: {
        id: user.id,
        tenantId: user.tenant_id,
        role: user.role,
        email: user.email,
      },
      csrfToken,
      sessionId: deviceSession.id,
    };
  }

  async logout(userId: string, sessionId?: string): Promise<void> {
    if (sessionId) {
      await this.deviceSessionsRepository.revokeSession(sessionId);
    } else {
      await this.deviceSessionsRepository.revokeAllUserSessions(userId);
    }
  }

  async getMe(userId: string): Promise<MeResponseDto> {
    const user = await this.usersRepository.findById(userId);
    if (!user) {
      throw new NotFoundException('User not found');
    }

    const tenant = await this.tenantsRepository.findById(user.tenant_id);
    if (!tenant) {
      throw new NotFoundException('Tenant not found');
    }

    return {
      id: user.id,
      tenantId: user.tenant_id,
      role: user.role,
      email: user.email,
      tenantName: tenant.name,
    };
  }

  private generateRefreshHash(sessionId: string, userId: string): string {
    const data = `${sessionId}:${userId}`;
    return crypto.createHash('sha256').update(data).digest('hex');
  }
}
