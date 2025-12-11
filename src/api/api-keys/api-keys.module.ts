import { DBModule } from '@db/db.module';
import { Module } from '@nestjs/common';
import { ApiKeysController } from './api-keys.controller';
import { ApiKeysService } from './services/api-keys.service';
import { ApiKeysRepository } from './repositories/api-keys.repository';
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';
import { GuardsModule } from '@common/guards/guards.module';
import { HashingService } from '@common/hashing/hashing.service';
import { BcryptService } from '@common/hashing/bcrypt.service';

@Module({
  imports: [DBModule, UsersModule, AuthModule, GuardsModule],
  controllers: [ApiKeysController],
  providers: [
    ApiKeysService,
    ApiKeysRepository,
    {
      provide: HashingService,
      useClass: BcryptService,
    },
  ],
  exports: [ApiKeysService, ApiKeysRepository],
})
export class ApiKeysModule {}
