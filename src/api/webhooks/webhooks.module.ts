import { Module } from '@nestjs/common';
import { WebhooksController } from './webhooks.controller';
import { WebhooksService } from './services/webhooks.service';
import { WebhooksRepository } from './repositories/webhooks.repository';
import { DBModule } from '@db/db.module';
import { GuardsModule } from '@common/guards/guards.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [DBModule, GuardsModule, AuthModule],
  controllers: [WebhooksController],
  providers: [WebhooksService, WebhooksRepository],
  exports: [WebhooksService, WebhooksRepository],
})
export class WebhooksModule {}
