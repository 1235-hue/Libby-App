import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { or } from '@prisma/orm-postgres/orm-client';
import { PaginationDto, paginated, pagination } from '../common/pagination.dto';
import { PrismaService } from '../database/prisma.service';
import { CreatePlaylistDto } from './dto/create-playlist.dto';

@Injectable()
export class PlaylistsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PaginationDto, userId?: string) {
    let collection = this.prisma.orm.public.ReadingPlaylist.where((p) =>
      or(p.visibility.eq('PUBLIC'), p.ownerId.eq(userId ?? '')),
    );
    if (query.search) {
      const term = `%${query.search}%`;
      collection = collection.where((p) => p.name.ilike(term));
    }
    const [rows, total] = await Promise.all([
      collection
        .orderBy((p) => p.createdAt.desc())
        .offset(pagination(query.page, query.limit).skip)
        .limit(pagination(query.page, query.limit).take)
        .include('owner', (o) => o.select('id', 'username'))
        .include('items', (i) => i.count())
        .include('followers', (f) => f.count())
        .all(),
      collection.aggregate((a) => ({ total: a.count() })),
    ]);
    const data = rows.map(({ items, followers, ...playlist }) => ({
      ...playlist,
      _count: { items, followers },
    }));
    return paginated(data, total.total, query.page, query.limit);
  }

  async create(ownerId: string, input: CreatePlaylistDto) {
    return this.prisma.orm.public.ReadingPlaylist.create({
      ...input,
      ownerId,
    });
  }

  async findVisible(id: string, userId?: string) {
    const playlist = await this.prisma.orm.public.ReadingPlaylist
      .include('owner', (o) => o.select('id', 'username'))
      .include('items', (i) =>
        i
          .orderBy((it) => it.position.asc())
          .include('publication', (p) =>
            p
              .include('authors', (a) =>
                a
                  .orderBy((pa) => pa.position.asc())
                  .include('author', (au) => au.select('name', 'slug')),
              )
              .include('media', (m) => m.where({ role: 'COVER' })),
          ),
      )
      .include('followers', (f) => f.count())
      .first({ id });
    if (!playlist) throw new NotFoundException('Playlist not found');
    if (playlist.visibility === 'PRIVATE' && playlist.ownerId !== userId) {
      throw new ForbiddenException('You cannot view this playlist');
    }
    const { followers, ...rest } = playlist;
    return { ...rest, _count: { followers } };
  }

  async addItem(ownerId: string, playlistId: string, publicationId: string) {
    const playlist = await this.prisma.orm.public.ReadingPlaylist
      .select('id', 'ownerId')
      .first({ id: playlistId });
    if (!playlist) throw new NotFoundException('Playlist not found');
    if (playlist.ownerId !== ownerId) {
      throw new ForbiddenException('Only the playlist owner can add works');
    }
    const publication = await this.prisma.orm.public.Publication.where({
      id: publicationId,
      status: 'PUBLISHED',
    })
      .select('id')
      .first();
    if (!publication) throw new NotFoundException('Published work not found');
    const last = await this.prisma.orm.public.PlaylistItem
      .where({ playlistId })
      .aggregate((a) => ({ max: a.max('position') }));
    return this.prisma.orm.public.PlaylistItem.create({
      playlistId,
      publicationId,
      position: (last.max ?? -1) + 1,
    });
  }

  async removeItem(
    ownerId: string,
    playlistId: string,
    publicationId: string,
  ) {
    const playlist = await this.prisma.orm.public.ReadingPlaylist
      .select('ownerId')
      .first({ id: playlistId });
    if (!playlist) throw new NotFoundException('Playlist not found');
    if (playlist.ownerId !== ownerId) {
      throw new ForbiddenException('Only the playlist owner can remove works');
    }
    await this.prisma.orm.public.PlaylistItem
      .where({ playlistId, publicationId })
      .deleteAll();
    return { success: true };
  }
}
