import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard, type AuthenticatedUser } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { PaginationDto } from '../common/pagination.dto';
import { AddLibraryEntryDto } from './dto/add-library-entry.dto';
import { LibraryService } from './library.service';

@ApiTags('library')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('library')
export class LibraryController {
  constructor(private readonly library: LibraryService) {}

  @Get()
  @ApiOperation({ summary: 'List the authenticated reader library' })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: PaginationDto) {
    return this.library.list(user.sub, query);
  }

  @Post()
  add(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: AddLibraryEntryDto,
  ) {
    return this.library.add(user.sub, input.publicationId);
  }

  @Delete(':publicationId')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('publicationId', new ParseUUIDPipe()) publicationId: string,
  ) {
    return this.library.remove(user.sub, publicationId);
  }
}
