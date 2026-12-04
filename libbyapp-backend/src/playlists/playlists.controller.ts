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
import { CreatePlaylistDto } from './dto/create-playlist.dto';
import { PlaylistsService } from './playlists.service';

@ApiTags('playlists')
@Controller('playlists') 
export class PlaylistsController {
  constructor(private readonly playlists: PlaylistsService) {}

  @Get()
  @ApiOperation({ summary: 'List public playlists' })
  list(@Query() query: PaginationDto) {
    return this.playlists.list(query);
  }

  @Post()
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: CreatePlaylistDto,
  ) {
    return this.playlists.create(user.sub, input);
  }

  @Get(':id')
  find(
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.playlists.findVisible(id);
  }

  @Get('mine/:id')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  findMine(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.playlists.findVisible(id, user.sub);
  }

  @Get('mine/list')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  mine(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: PaginationDto,
  ) {
    return this.playlists.list(query, user.sub);
  }

  @Post(':id/items/:publicationId')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  addItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) playlistId: string,
    @Param('publicationId', new ParseUUIDPipe()) publicationId: string,
  ) {
    return this.playlists.addItem(user.sub, playlistId, publicationId);
  }

  @Delete(':id/items/:publicationId')
  @UseGuards(AuthGuard)
  @ApiBearerAuth()
  removeItem(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) playlistId: string,
    @Param('publicationId', new ParseUUIDPipe()) publicationId: string,
  ) {
    return this.playlists.removeItem(user.sub, playlistId, publicationId);
  }
}
