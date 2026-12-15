import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { PublicationsModule } from '../../publications.module';
import { BookmarksController } from './bookmarks.controller';
import { BookmarksService } from './bookmarks.service';

@Module({
  imports: [AuthModule, PublicationsModule],
  controllers: [BookmarksController],
  providers: [BookmarksService],
})
export class BookmarksModule {}
