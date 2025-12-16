import { Module } from '@nestjs/common';
import { InvoicesController } from './invoices.controller';
import { InvoicesService } from './services/invoices.service';
import { InvoicesRepository } from './repositories/invoices.repository';
import { DBModule } from '@db/db.module';
import { GuardsModule } from '@common/guards/guards.module';
import { AuthModule } from '../auth/auth.module';

@Module({
  imports: [DBModule, GuardsModule, AuthModule],
  controllers: [InvoicesController],
  providers: [InvoicesService, InvoicesRepository],
  exports: [InvoicesService, InvoicesRepository],
})
export class InvoicesModule {}
