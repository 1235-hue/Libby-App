import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PlaylistVisibility, PublicationStatus, Prisma } from '../database/prisma-client';
import { PaginationDto, paginated, pagination } from '../common/pagination.dto';
import { PrismaService } from '../database/prisma.service';
import { CreatePlaylistDto } from './dto/create-playlist.dto';

@Injectable()
export class PlaylistsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: PaginationDto, userId?: string) {
    const where: Prisma.ReadingPlaylistWhereInput = {
      OR: [
        { visibility: PlaylistVisibility.PUBLIC },
        ...(userId ? [{ ownerId: userId }] : []),
      ],
      ...(query.search
        ? { name: { contains: query.search, mode: 'insensitive' as const } }
        : {}),
    };
    const [data, total] = await this.prisma.$transaction([
      this.prisma.readingPlaylist.findMany({
        where,
        ...pagination(query.page, query.limit),
        orderBy: { createdAt: 'desc' },
        include: {
          owner: { select: { id: true, username: true } },
          _count: { select: { items: true, followers: true } },
        },
      }),
      this.prisma.readingPlaylist.count({ where }),
    ]);
    return paginated(data, total, query.page, query.limit);
  }

  async create(ownerId: string, input: CreatePlaylistDto) {
    return this.prisma.readingPlaylist.create({
      data: { ...input, ownerId },
    });
  }

  async findVisible(id: string, userId?: string) {
    const playlist = await this.prisma.readingPlaylist.findUnique({
      where: { id },
      include: {
        owner: { select: { id: true, username: true } },
        items: {
          orderBy: { position: 'asc' },
          include: {
            publication: {
              include: {
                authors: {
                  include: { author: { select: { name: true, slug: true } } },
                  orderBy: { position: 'asc' },
                },
                media: { where: { role: 'COVER' } },
              },
            },
          },
        },
        _count: { select: { followers: true } },
      },
    });
    if (!playlist) throw new NotFoundException('Playlist not found');
    if (
      playlist.visibility === PlaylistVisibility.PRIVATE &&
      playlist.ownerId !== userId
    ) {
      throw new ForbiddenException('You cannot view this playlist');
    }
    return playlist;
  }

  async addItem(ownerId: string, playlistId: string, publicationId: string) {
    const playlist = await this.prisma.readingPlaylist.findUnique({
      where: { id: playlistId },
      select: { id: true, ownerId: true },
    });
    if (!playlist) throw new NotFoundException('Playlist not found');
    if (playlist.ownerId !== ownerId) {
      throw new ForbiddenException('Only the playlist owner can add works');
    }
    const publication = await this.prisma.publication.findFirst({
      where: { id: publicationId, status: PublicationStatus.PUBLISHED },
      select: { id: true },
    });
    if (!publication) throw new NotFoundException('Published work not found');
    const last = await this.prisma.playlistItem.aggregate({
      where: { playlistId },
      _max: { position: true },
    });
    return this.prisma.playlistItem.create({
      data: {
        playlistId,
        publicationId,
        position: (last._max.position ?? -1) + 1,
      },
    });
  }

  async removeItem(ownerId: string, playlistId: string, publicationId: string) {
    const playlist = await this.prisma.readingPlaylist.findUnique({
      where: { id: playlistId },
      select: { ownerId: true },
    });
    if (!playlist) throw new NotFoundException('Playlist not found');
    if (playlist.ownerId !== ownerId) {
      throw new ForbiddenException('Only the playlist owner can remove works');
    }
    await this.prisma.playlistItem.deleteMany({ where: { playlistId, publicationId } });
    return { success: true };
  }
}
