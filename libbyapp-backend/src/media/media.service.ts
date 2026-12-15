import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary } from 'cloudinary';
import { randomUUID } from 'node:crypto';
import { MediaRole, UserStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { MediaConfirmDto } from './dto/media-confirm.dto';
import { MediaPurpose, MediaSignatureDto } from './dto/media-signature.dto';

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024;
const MIME_TYPES_BY_FORMAT: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  avif: 'image/avif',
  pdf: 'application/pdf',
  epub: 'application/epub+zip',
};

function cloudinaryStatus(error: unknown): number | undefined {
  if (
    typeof error === 'object' &&
    error !== null &&
    'http_code' in error &&
    typeof error.http_code === 'number'
  ) {
    return error.http_code;
  }
  return undefined;
}

@Injectable()
export class MediaService {
  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    cloudinary.config({
      cloud_name: this.config.getOrThrow<string>('CLOUDINARY_CLOUD_NAME'),
      api_key: this.config.getOrThrow<string>('CLOUDINARY_API_KEY'),
      api_secret: this.config.getOrThrow<string>('CLOUDINARY_API_SECRET'),
      secure: true,
    });
  }

  createSignature(userId: string, input: MediaSignatureDto) {
    const timestamp = Math.floor(Date.now() / 1000);
    const folder = `libbyapp/${input.purpose.toLowerCase()}/${userId}`;
    const publicId = `${input.publicIdPrefix?.replace(/[^a-zA-Z0-9_-]/g, '-') || 'upload'}-${randomUUID()}`;
    const params = {
      timestamp,
      folder,
      public_id: publicId,
      allowed_formats: 'jpg,jpeg,png,webp,avif,pdf,epub',
      transformation: 'q_auto,f_auto',
    };
    const signature = cloudinary.utils.api_sign_request(
      params,
      this.config.getOrThrow<string>('CLOUDINARY_API_SECRET'),
    );
    return {
      cloudName: this.config.getOrThrow<string>('CLOUDINARY_CLOUD_NAME'),
      apiKey: this.config.getOrThrow<string>('CLOUDINARY_API_KEY'),
      timestamp,
      signature,
      folder,
      publicId,
      allowedFormats: params.allowed_formats,
      maxFileSizeBytes: MAX_FILE_SIZE_BYTES,
    };
  }

  async confirm(userId: string, input: MediaConfirmDto) {
    const cloudName = this.config.getOrThrow<string>('CLOUDINARY_CLOUD_NAME');
    const expectedFolder = `libbyapp/${input.purpose.toLowerCase()}/${userId}`;
    this.validateSecureUrl(input.secureUrl, cloudName);
    const asset = await this.findUploadedAsset(input);
    const assetFolder = asset.asset_folder ?? asset.folder;
    const acceptedPublicIds = new Set([
      input.publicId,
      `${expectedFolder}/${input.publicId}`,
    ]);
    if (
      !acceptedPublicIds.has(asset.public_id) ||
      assetFolder !== expectedFolder ||
      asset.secure_url !== input.secureUrl
    ) {
      throw new ForbiddenException('Uploaded media does not belong to this user');
    }

    const format =
      typeof asset.format === 'string' ? asset.format.toLowerCase() : '';
    const mimeType = MIME_TYPES_BY_FORMAT[format];
    if (
      !mimeType ||
      typeof asset.bytes !== 'number' ||
      asset.bytes < 0 ||
      asset.bytes > MAX_FILE_SIZE_BYTES
    ) {
      throw new BadRequestException('Unsupported or oversized uploaded media');
    }
    if (
      (input.format && input.format.toLowerCase() !== format) ||
      (input.mimeType && input.mimeType !== mimeType)
    ) {
      throw new BadRequestException('Uploaded media metadata does not match the asset');
    }

    const role = this.roleForPurpose(input.purpose);
    const publicationId = input.publicationId;
    let publication: { id: string } | null = null;
    if (publicationId) {
      const creator = await this.prisma.user.findUnique({
        where: { id: userId },
        select: { role: true, status: true },
      });
      if (
        !creator ||
        creator.status !== UserStatus.ACTIVE ||
        !['AUTHOR', 'ORGANIZATION', 'ADMIN'].includes(creator.role)
      ) {
        throw new ForbiddenException('Only creators can attach publication media');
      }
      if (creator.role === 'ADMIN') {
        publication = await this.prisma.publication.findUnique({
          where: { id: publicationId },
          select: { id: true },
        });
      } else {
        publication = await this.prisma.publication.findFirst({
          where: {
            id: publicationId,
            authors: { some: { author: { is: { userId } } } },
          },
          select: { id: true },
        });
      }
      if (!publication) {
        throw new NotFoundException('Publication not found or not owned by this creator');
      }
    }
    return this.prisma.mediaAsset.create({
      data: {
        publicationId: publication?.id,
        uploadedById: userId,
        role,
        url: input.secureUrl,
        provider: 'cloudinary',
        providerAssetId: asset.public_id,
        mimeType,
      },
    });
  }

  private validateSecureUrl(secureUrl: string, cloudName: string): void {
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(secureUrl);
    } catch {
      throw new BadRequestException('Media URL must be a valid Cloudinary URL');
    }
    const cloudNamePath = `/${cloudName}/`;
    if (
      parsedUrl.protocol !== 'https:' ||
      parsedUrl.hostname !== 'res.cloudinary.com' ||
      !parsedUrl.pathname.startsWith(cloudNamePath)
    ) {
      throw new BadRequestException('Media URL must be hosted by this Cloudinary account');
    }
  }

  private async findUploadedAsset(input: MediaConfirmDto) {
    try {
      return await cloudinary.api.resource(input.publicId, {
        resource_type: input.format?.toLowerCase() === 'epub' ? 'raw' : 'image',
      });
    } catch (error: unknown) {
      if (cloudinaryStatus(error) === 404) {
        throw new BadRequestException('Uploaded media asset was not found');
      }
      throw error;
    }
  }

  async remove(userId: string, mediaId: string) {
    const media = await this.prisma.mediaAsset.findUnique({
      where: { id: mediaId },
      select: { id: true, uploadedById: true, providerAssetId: true },
    });
    if (!media) throw new NotFoundException('Media not found');
    if (media.uploadedById !== userId) {
      throw new ForbiddenException('Only the uploader can delete this media');
    }
    if (media.providerAssetId) {
      await cloudinary.uploader.destroy(media.providerAssetId).catch(() => {
        throw new BadRequestException('Cloudinary deletion failed');
      });
    }
    await this.prisma.mediaAsset.delete({ where: { id: mediaId } });
    return { success: true };
  }

  async removePublicationAssets(publicationId: string): Promise<void> {
    const assets = await this.prisma.mediaAsset.findMany({
      where: { publicationId },
      select: { id: true, provider: true, providerAssetId: true, mimeType: true },
    });
    for (const asset of assets) {
      if (asset.provider !== 'cloudinary' || !asset.providerAssetId) continue;
      try {
        await cloudinary.uploader.destroy(asset.providerAssetId, {
          resource_type:
            asset.mimeType === 'application/epub+zip' ? 'raw' : 'image',
        });
      } catch {
        throw new BadRequestException('Cloudinary deletion failed');
      }
    }
    await this.prisma.mediaAsset.deleteMany({ where: { publicationId } });
  }

  private roleForPurpose(purpose: MediaPurpose): MediaRole {
    if (purpose === MediaPurpose.COVER) return MediaRole.COVER;
    if (purpose === MediaPurpose.THUMBNAIL) return MediaRole.THUMBNAIL;
    if (purpose === MediaPurpose.ATTACHMENT) return MediaRole.ATTACHMENT;
    return MediaRole.COVER;
  }
}
