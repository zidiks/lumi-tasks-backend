import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { SpacesModule } from '../spaces/spaces.module';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';

@Module({
  imports: [JwtModule.register({}), SpacesModule],
  controllers: [TasksController],
  providers: [TasksService],
  exports: [TasksService],
})
export class TasksModule {}
