import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard, type AuthenticatedUser } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { CreatorService } from './creator.service';
import { CreateBookDto } from './dto/create-book.dto';
import { CreateChapterDto } from './dto/create-chapter.dto';
import { CreateDraftDto } from './dto/create-draft.dto';
import { ReorderChaptersDto } from './dto/reorder-chapters.dto';
import { UpdateBookDto } from './dto/update-book.dto';
import { UpdateChapterDto } from './dto/update-chapter.dto';

@ApiTags('creator')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles('AUTHOR', 'ORGANIZATION', 'ADMIN')
@Controller('creator')
export class CreatorController {
  constructor(private readonly creator: CreatorService) {}

  @Get('books')
  @ApiOperation({ summary: 'List the current creator’s books' })
  listBooks(@CurrentUser() user: AuthenticatedUser) {
    return this.creator.listBooks(user.sub);
  }

  @Post('books')
  @ApiOperation({ summary: 'Create a book draft' })
  createBook(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateBookDto,
  ) {
    return this.creator.createBook(user.sub, input);
  }

  @Get('books/:bookId')
  @ApiOperation({ summary: 'Get an owned book and its chapters' })
  getBook(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookId', new ParseUUIDPipe()) bookId: string,
  ) {
    return this.creator.getBook(user.sub, bookId);
  }

  @Patch('books/:bookId')
  @ApiOperation({ summary: 'Update book metadata' })
  updateBook(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookId', new ParseUUIDPipe()) bookId: string,
    @Body() input: UpdateBookDto,
  ) {
    return this.creator.updateBook(user.sub, bookId, input);
  }

  @Delete('books/:bookId')
  @ApiOperation({ summary: 'Delete an owned book without purchase history' })
  deleteBook(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookId', new ParseUUIDPipe()) bookId: string,
  ) {
    return this.creator.deleteBook(user.sub, bookId);
  }

  @Post('books/:bookId/publish')
  @ApiOperation({ summary: 'Publish an owned book' })
  publishBook(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookId', new ParseUUIDPipe()) bookId: string,
  ) {
    return this.creator.publishBook(user.sub, bookId);
  }

  @Post('books/:bookId/hide')
  hideBook(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookId', new ParseUUIDPipe()) bookId: string,
  ) {
    return this.creator.hideBook(user.sub, bookId);
  }

  @Post('books/:bookId/draft')
  returnBookToDraft(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookId', new ParseUUIDPipe()) bookId: string,
  ) {
    return this.creator.draftBook(user.sub, bookId);
  }

  @Post('books/:bookId/chapters')
  @ApiOperation({ summary: 'Create a chapter draft' })
  createChapter(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookId', new ParseUUIDPipe()) bookId: string,
    @Body() input: CreateChapterDto,
  ) {
    return this.creator.createChapter(user.sub, bookId, input);
  }

  @Patch('books/:bookId/chapters/reorder')
  @ApiOperation({ summary: 'Reorder all chapters in an owned book' })
  reorderChapters(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookId', new ParseUUIDPipe()) bookId: string,
    @Body() input: ReorderChaptersDto,
  ) {
    return this.creator.reorderChapters(user.sub, bookId, input);
  }

  @Patch('books/:bookId/chapters/:chapterId')
  updateChapter(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookId', new ParseUUIDPipe()) bookId: string,
    @Param('chapterId', new ParseUUIDPipe()) chapterId: string,
    @Body() input: UpdateChapterDto,
  ) {
    return this.creator.updateChapter(user.sub, bookId, chapterId, input);
  }

  @Delete('books/:bookId/chapters/:chapterId')
  deleteChapter(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookId', new ParseUUIDPipe()) bookId: string,
    @Param('chapterId', new ParseUUIDPipe()) chapterId: string,
  ) {
    return this.creator.deleteChapter(user.sub, bookId, chapterId);
  }

  @Post('books/:bookId/chapters/:chapterId/publish')
  publishChapter(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookId', new ParseUUIDPipe()) bookId: string,
    @Param('chapterId', new ParseUUIDPipe()) chapterId: string,
  ) {
    return this.creator.publishChapter(user.sub, bookId, chapterId);
  }

  @Post('books/:bookId/chapters/:chapterId/hide')
  hideChapter(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookId', new ParseUUIDPipe()) bookId: string,
    @Param('chapterId', new ParseUUIDPipe()) chapterId: string,
  ) {
    return this.creator.hideChapter(user.sub, bookId, chapterId);
  }

  @Post('books/:bookId/chapters/:chapterId/draft')
  returnChapterToDraft(
    @CurrentUser() user: AuthenticatedUser,
    @Param('bookId', new ParseUUIDPipe()) bookId: string,
    @Param('chapterId', new ParseUUIDPipe()) chapterId: string,
  ) {
    return this.creator.draftChapter(user.sub, bookId, chapterId);
  }

  @Get('drafts')
  list(@CurrentUser() user: AuthenticatedUser) {
    return this.creator.list(user.sub);
  }

  @Post('drafts')
  @ApiOperation({ summary: 'Create a creator draft' })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreateDraftDto,
  ) {
    return this.creator.create(user.sub, input);
  }

  @Patch('drafts/:id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() input: CreateDraftDto,
  ) {
    return this.creator.update(user.sub, id, input);
  }

  @Post('drafts/:id/publish')
  publish(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.creator.publish(user.sub, id);
  }

  @Post('drafts/:id/archive')
  archive(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.creator.archive(user.sub, id);
  }
}
