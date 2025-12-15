import { Module } from '@nestjs/common';
import { UsageController } from './usage.controller';
import { UsageService } from './services/usage.service';
import { UsageRepository } from './repositories/usage.repository';
import { DBModule } from '@db/db.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [DBModule, AuthModule],
  controllers: [UsageController],
  providers: [UsageService, UsageRepository],
  exports: [UsageService, UsageRepository],
})
export class UsageModule {}
