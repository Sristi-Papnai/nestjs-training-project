import { DBModule } from '@db/db.module';
import { Module } from '@nestjs/common';
import { UsersRepository } from './repositories/users.repository';

@Module({
  imports: [DBModule],
  providers: [UsersRepository],
  exports: [UsersRepository],
})
export class UsersModule {}
