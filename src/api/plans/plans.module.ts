import { DBModule } from '@db/db.module';
import { Module } from '@nestjs/common';
import { PlansController } from './plans.controller';
import { PlansService } from './services/plans.service';
import { PlansRepository } from './repositories/plans.repository';

@Module({
  imports: [DBModule],
  controllers: [PlansController],
  providers: [PlansService, PlansRepository],
  exports: [PlansService, PlansRepository],
})
export class PlansModule {}
