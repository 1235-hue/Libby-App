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
import { UpdatePlaylistDto } from './dto/update-playlist.dto';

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

  async update(ownerId: string, playlistId: string, input: UpdatePlaylistDto) {
    const playlist = await this.prisma.readingPlaylist.findUnique({
      where: { id: playlistId },
      select: { ownerId: true },
    });
    if (!playlist) throw new NotFoundException('Playlist not found');
    if (playlist.ownerId !== ownerId) {
      throw new ForbiddenException('Only the playlist owner can update it');
    }
    return this.prisma.readingPlaylist.update({
      where: { id: playlistId },
      data: input,
    });
  }

  async remove(ownerId: string, playlistId: string): Promise<{ success: true }> {
    const playlist = await this.prisma.readingPlaylist.findUnique({
      where: { id: playlistId },
      select: { ownerId: true },
    });
    if (!playlist) throw new NotFoundException('Playlist not found');
    if (playlist.ownerId !== ownerId) {
      throw new ForbiddenException('Only the playlist owner can delete it');
    }
    await this.prisma.readingPlaylist.delete({ where: { id: playlistId } });
    return { success: true };
  }

  async reorder(ownerId: string, playlistId: string, publicationIds: string[]) {
    const playlist = await this.prisma.readingPlaylist.findUnique({
      where: { id: playlistId },
      select: { ownerId: true },
    });
    if (!playlist) throw new NotFoundException('Playlist not found');
    if (playlist.ownerId !== ownerId) {
      throw new ForbiddenException('Only the playlist owner can reorder it');
    }
    const existing = await this.prisma.playlistItem.findMany({
      where: { playlistId },
      select: { publicationId: true },
    });
    const existingIds = new Set(existing.map((item) => item.publicationId));
    if (
      publicationIds.length !== existingIds.size ||
      publicationIds.some((id) => !existingIds.has(id))
    ) {
      throw new NotFoundException('Reorder list must contain every playlist publication');
    }
    await this.prisma.$transaction(
      publicationIds.map((publicationId, position) =>
        this.prisma.playlistItem.update({
          where: {
            playlistId_publicationId: { playlistId, publicationId },
          },
          data: { position },
        }),
      ),
    );
    return this.findVisible(playlistId, ownerId);
  }
}
