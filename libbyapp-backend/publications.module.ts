import { Module } from '@nestjs/common';
import { AuthModule } from './src/auth/auth.module';
import { PublicationsController } from './src/publications/publications.controller';
import { PublicationsService } from './src/publications/publications.service';

@Module({
  imports: [AuthModule],
  controllers: [PublicationsController],
  providers: [PublicationsService],
  exports: [PublicationsService],
})
export class PublicationsModule {}
