import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PublicationsModule } from '../../publications.module';
import { ReadingProgressController } from './reading-progress.controller';
import { ReadingProgressService } from './reading-progress.service';

@Module({
  imports: [AuthModule, PublicationsModule],
  controllers: [ReadingProgressController],
  providers: [ReadingProgressService],
})
export class ReadingProgressModule {}
