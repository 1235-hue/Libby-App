import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../common/roles.guard';
import { MediaModule } from '../media/media.module';
import { CreatorController } from './creator.controller';
import { CreatorService } from './creator.service';

@Module({
  imports: [AuthModule, MediaModule],
  controllers: [CreatorController],
  providers: [CreatorService, RolesGuard],
})
export class CreatorModule {}
