import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard, type AuthenticatedUser } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { CreateBookmarkDto } from './dto/create-bookmark.dto';
import { BookmarksService } from './bookmarks.service';

@ApiTags('bookmarks')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('bookmarks')
export class BookmarksController {
  constructor(private readonly bookmarks: BookmarksService) {}

  @Get()
  @ApiOperation({ summary: 'List the authenticated user bookmarks' })
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.bookmarks.list(user.sub);
  }

  @Post()
  @ApiOperation({ summary: 'Create a bookmark' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateBookmarkDto,
  ) {
    return this.bookmarks.create(user.sub, input);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete a bookmark owned by the authenticated user' })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.bookmarks.remove(user.sub, id);
  }
}
