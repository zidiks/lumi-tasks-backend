import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { SpacesController } from './spaces.controller';
import { SpacesService } from './spaces.service';

@Module({
  imports: [JwtModule.register({})],
  controllers: [SpacesController],
  providers: [SpacesService],
  exports: [SpacesService],
})
export class SpacesModule {}
