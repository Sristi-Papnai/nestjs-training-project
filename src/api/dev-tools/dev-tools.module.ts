import { Module } from '@nestjs/common';
import { DevToolsController } from './dev-tools.controller';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { CronUIModule } from '@cron/cron-ui.module';

@Module({
  imports: [
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, 'views'),
      renderPath: '/dev-tools',
    }),
    CronUIModule, // Import to access CronScheduler
  ],
  controllers: [DevToolsController],
  providers: [],
})
export class DevToolsModule {}
