import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { or } from '@prisma/orm-postgres/orm-client';
import { PaginationDto, paginated, pagination } from '../common/pagination.dto';
import { PlaylistVisibility } from '../common/enums';
import { PrismaService } from '../database/prisma.service';
import { CreatePlaylistDto } from './dto/create-playlist.dto';

@Injectable()
export class PlaylistsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PaginationDto, userId?: string) {
    const visible = this.prisma.readingPlaylist.where((playlist) =>
      userId
        ? or(
            playlist.visibility.eq(PlaylistVisibility.PUBLIC),
            playlist.ownerId.eq(userId),
          )
        : playlist.visibility.eq(PlaylistVisibility.PUBLIC),
    );
    const filtered = query.search
      ? visible.where((playlist) => playlist.name.ilike(`%${query.search}%`))
      : visible;
    const [data, total] = await Promise.all([
      filtered
        .offset((query.page - 1) * query.limit)
        .limit(query.limit)
        .orderBy((playlist) => playlist.createdAt.desc())
        .include('owner', (owner) => owner.select('id', 'username'))
        .include('items', (items) => items.count())
        .include('followers', (followers) => followers.count())
        .all(),
      filtered.aggregate((aggregate) => ({ total: aggregate.count() })),
    ]);
    const rows = data.map(({ items, followers, ...playlist }) => ({
      ...playlist,
      _count: { items, followers },
    }));
    return paginated(rows, total.total, query.page, query.limit);
  }

  async create(ownerId: string, input: CreatePlaylistDto) {
    return this.prisma.readingPlaylist.create({ ...input, ownerId });
  }

  async findVisible(id: string, userId?: string) {
    const playlist = await this.prisma.readingPlaylist
      .include('owner', (owner) => owner.select('id', 'username'))
      .include('items', (items) =>
        items
          .orderBy((item) => item.position.asc())
          .include('publication', (publication) =>
            publication
              .include('authors', (authors) =>
                authors
                  .orderBy((author) => author.position.asc())
                  .include('author', (author) =>
                    author.select('name', 'slug'),
                  ),
              )
              .include('media', (media) => media.where({ role: 'COVER' })),
          ),
      )
      .first({ id });
    if (!playlist) throw new NotFoundException('Playlist not found');
    const followers = await this.prisma.playlistFollow
      .where({ playlistId: playlist.id })
      .aggregate((aggregate) => ({ total: aggregate.count() }));
    const withCount = { ...playlist, _count: { followers: followers.total } };
    if (
      withCount.visibility === PlaylistVisibility.PRIVATE &&
      withCount.ownerId !== userId
    ) {
      throw new ForbiddenException('You cannot view this playlist');
    }
    return withCount;
  }

  async addItem(ownerId: string, playlistId: string, publicationId: string) {
    const playlist = await this.prisma.readingPlaylist
      .select('id', 'ownerId')
      .first({ id: playlistId });
    if (!playlist) throw new NotFoundException('Playlist not found');
    if (playlist.ownerId !== ownerId) {
      throw new ForbiddenException('Only the playlist owner can add works');
    }
    const publication = await this.prisma.publication
      .where({ id: publicationId, status: 'PUBLISHED' })
      .select('id')
      .first();
    if (!publication) throw new NotFoundException('Published work not found');
    const last = await this.prisma.playlistItem
      .where({ playlistId })
      .aggregate((aggregate) => ({ maxPosition: aggregate.max('position') }));
    return this.prisma.playlistItem.create({
      playlistId,
      publicationId,
      position: (last.maxPosition ?? -1) + 1,
    });
  }

  async removeItem(ownerId: string, playlistId: string, publicationId: string) {
    const playlist = await this.prisma.readingPlaylist
      .select('ownerId')
      .first({ id: playlistId });
    if (!playlist) throw new NotFoundException('Playlist not found');
    if (playlist.ownerId !== ownerId) {
      throw new ForbiddenException('Only the playlist owner can remove works');
    }
    await this.prisma.playlistItem
      .where({ playlistId, publicationId })
      .deleteAll();
    return { success: true };
  }
}
