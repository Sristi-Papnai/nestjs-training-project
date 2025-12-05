import { RouteNames } from '@common/route-names';
import { ApiResponse } from '@common/dto/api-response';
import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Request, Response } from 'express';
import { AuthService } from './services/auth.service';
import { LoginDto } from './dto/login.dto';
import { SignupDto } from './dto/signup.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { MeResponseDto } from './dto/me-response.dto';
import { JwtAuthGuard, AuthenticatedRequest } from './guards/jwt-auth.guard';
import { AuthJwtService } from './services/jwt.service';
import { ConfigService } from '@nestjs/config';
import { EnvConfig } from '@config/env.config';

@Controller({ path: RouteNames.AUTH, version: '1' })
@ApiTags('Authentication')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly jwtService: AuthJwtService,
    private readonly configService: ConfigService<EnvConfig>
  ) {}

  private buildTokenPayload(
    userId: string,
    email: string,
    tenantId: string,
    role: string,
    sessionId?: string
  ) {
    return {
      sub: userId,
      email,
      tenantId,
      role,
      ...(sessionId ? { sessionId } : {}),
    };
  }

  @Post('signup')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Sign up a new user and tenant' })
  @ApiCreatedResponse({ description: 'User successfully registered', type: AuthResponseDto })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiConflictResponse({ description: 'User already exists' })
  async signup(
    @Body() signupDto: SignupDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Promise<ApiResponse<AuthResponseDto>> {
    const deviceInfo = req.headers['user-agent'] || undefined;
    const result = await this.authService.signup(signupDto, deviceInfo);

    // Generate tokens with sessionId
    const tokenPayload = this.buildTokenPayload(
      result.user.id,
      result.user.email,
      result.user.tenantId,
      result.user.role,
      result.sessionId
    );
    const accessToken = this.jwtService.generateAccessToken(tokenPayload);
    const refreshToken = this.jwtService.generateRefreshToken(tokenPayload);

    // Set cookies
    const isProduction = this.configService.get<string>('NODE_ENV') === 'production';

    res.cookie('sid', accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000, // 15 minutes
    });

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return {
      statusCode: HttpStatus.CREATED,
      status: 'Success',
      message: 'User successfully registered',
      data: {
        ...result,
        accessToken,
      },
    };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Login user' })
  @ApiCreatedResponse({ description: 'User successfully logged in', type: AuthResponseDto })
  @ApiUnauthorizedResponse({ description: 'Invalid credentials' })
  async login(
    @Body() loginDto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Promise<ApiResponse<AuthResponseDto>> {
    const deviceInfo = req.headers['user-agent'] || undefined;
    const result = await this.authService.login(loginDto, deviceInfo);

    // Generate tokens with sessionId
    const tokenPayload = this.buildTokenPayload(
      result.user.id,
      result.user.email,
      result.user.tenantId,
      result.user.role,
      result.sessionId
    );

    console.log('in login controller');
    const accessToken = this.jwtService.generateAccessToken(tokenPayload);
    const refreshToken = this.jwtService.generateRefreshToken(tokenPayload);

    // Set cookies
    const isProduction = this.configService.get<string>('NODE_ENV') === 'production';

    res.cookie('sid', accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000, // 15 minutes
    });

    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return {
      statusCode: HttpStatus.OK,
      status: 'Success',
      message: 'User successfully logged in',
      data: {
        ...result,
        accessToken,
      },
    };
  }

  @Post('logout')
  @ApiBearerAuth('access-token')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Logout user' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  async logout(
    @Req() req: AuthenticatedRequest,
    @Res({ passthrough: true }) res: Response
  ): Promise<ApiResponse<null>> {
    if (req.user) {
      await this.authService.logout(req.user.id, req.user.sessionId);
    }

    // Clear cookies
    res.clearCookie('sid');
    res.clearCookie('refresh_token');

    return {
      statusCode: HttpStatus.OK,
      status: 'Success',
      message: 'User successfully logged out',
      data: null,
    };
  }

  @Post('refresh')
  @ApiBearerAuth('access-token')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Refresh access token' })
  @ApiUnauthorizedResponse({ description: 'Invalid refresh token' })
  async refresh(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response
  ): Promise<ApiResponse<AuthResponseDto>> {
    const refreshToken = req.cookies?.['refresh_token'] || req.body.refreshToken;

    if (!refreshToken) {
      throw new Error('Refresh token not provided');
    }

    const result = await this.authService.refresh(refreshToken);

    // Generate new access token with sessionId
    const tokenPayload = this.buildTokenPayload(
      result.user.id,
      result.user.email,
      result.user.tenantId,
      result.user.role,
      result.sessionId
    );
    const accessToken = this.jwtService.generateAccessToken(tokenPayload);

    // Set new access token cookie
    const isProduction = this.configService.get<string>('NODE_ENV') === 'production';

    res.cookie('sid', accessToken, {
      httpOnly: true,
      secure: isProduction,
      sameSite: 'strict',
      maxAge: 15 * 60 * 1000, // 15 minutes
    });

    return {
      statusCode: HttpStatus.OK,
      status: 'Success',
      message: 'Token refreshed successfully',
      data: result,
    };
  }

  @Get('me')
  @ApiBearerAuth('access-token')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Get current user profile' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  async getMe(@Req() req: AuthenticatedRequest): Promise<ApiResponse<MeResponseDto>> {
    if (!req.user) {
      throw new Error('User not found in request');
    }

    const result = await this.authService.getMe(req.user.id);

    return {
      statusCode: HttpStatus.OK,
      status: 'Success',
      message: 'User profile retrieved successfully',
      data: result,
    };
  }
}
