import { Global, Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { UserEntity } from '@/modules/users/entities/user.entity';
import { SessionEntity } from '@/modules/users/entities/session.entity';

import { UserRepository } from '@/modules/repositories/repositories/user.repository';
import { SessionRepository } from '@/modules/repositories/repositories/session.repository';

const providers = [UserRepository, SessionRepository];
@Global()
@Module({
  imports: [TypeOrmModule.forFeature([UserEntity, SessionEntity])],
  providers,
  exports: providers,
})
export class RepositoriesModule {}
