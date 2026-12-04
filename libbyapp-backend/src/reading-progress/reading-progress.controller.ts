import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Put,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard, type AuthenticatedUser } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { PaginationDto } from '../common/pagination.dto';
import { ReadingProgressService } from './reading-progress.service';
import { UpdateReadingProgressDto } from './dto/update-reading-progress.dto';

@ApiTags('reading progress')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('reading-progress')
export class ReadingProgressController {
  constructor(private readonly progress: ReadingProgressService) {}

  @Get()
  @ApiOperation({ summary: 'List reading progress for the authenticated reader' })
  list(@CurrentUser() user: AuthenticatedUser, @Query() query: PaginationDto) {
    return this.progress.list(user.sub, query);
  }

  @Put(':publicationId')
  @ApiOperation({ summary: 'Create or update reading progress' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('publicationId', new ParseUUIDPipe()) publicationId: string,
    @Body() input: UpdateReadingProgressDto,
  ) {
    return this.progress.update(user.sub, publicationId, input);
  }
}
