import { DBModule } from '@db/db.module';
import { HashingService } from '@common/hashing/hashing.service';
import { BcryptService } from '@common/hashing/bcrypt.service';
import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EnvConfig } from '@config/env.config';
import { AuthController } from './auth.controller';
import { AuthService } from './services/auth.service';
import { AuthJwtService } from './services/jwt.service';
import { PlansRepository } from './repositories/plans.repository';
import { TenantsRepository } from './repositories/tenants.repository';
import { UsersRepository } from './repositories/users.repository';
import { DeviceSessionsRepository } from './repositories/device-sessions.repository';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@Module({
  imports: [
    DBModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService<EnvConfig>) => ({
        secret: configService.get<string>('JWT_SECRET')!,
        signOptions: {
          expiresIn: configService.get<string>('JWT_EXPIRATION_TIME')!,
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    AuthJwtService,
    PlansRepository,
    TenantsRepository,
    UsersRepository,
    DeviceSessionsRepository,
    JwtAuthGuard,
    {
      provide: HashingService,
      useClass: BcryptService,
    },
  ],
  exports: [AuthService, JwtAuthGuard, AuthJwtService],
})
export class AuthModule {}
