import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MediaRole, UserStatus } from '@prisma/client';
import { v2 as cloudinary } from 'cloudinary';
import { PrismaService } from '../database/prisma.service';
import { MediaConfirmDto } from './dto/media-confirm.dto';
import { MediaPurpose } from './dto/media-signature.dto';
import { MediaService } from './media.service';

jest.mock('cloudinary', () => ({
  v2: {
    config: jest.fn(),
    api: { resource: jest.fn() },
    utils: { api_sign_request: jest.fn() },
    uploader: { destroy: jest.fn() },
  },
}));

const userId = '00000000-0000-4000-8000-000000000001';
const publicationId = '00000000-0000-4000-8000-000000000002';
const publicId = 'cover-asset';
const cloudName = 'test-cloud';
const secureUrl = `https://res.cloudinary.com/${cloudName}/image/upload/${publicId}.jpg`;
const expectedFolder = `libbyapp/cover/${userId}`;
const validInput: MediaConfirmDto = {
  purpose: MediaPurpose.COVER,
  publicId,
  secureUrl,
  format: 'jpg',
  mimeType: 'image/jpeg',
  publicationId,
};

const cloudinaryApi = cloudinary as unknown as {
  api: { resource: jest.Mock };
};

function createService() {
  const prisma = {
    user: {
      findUnique: jest.fn().mockResolvedValue({
        role: 'AUTHOR',
        status: UserStatus.ACTIVE,
      }),
    },
    publication: {
      findFirst: jest.fn().mockResolvedValue({ id: publicationId }),
      findUnique: jest.fn().mockResolvedValue({ id: publicationId }),
    },
    mediaAsset: {
      create: jest.fn().mockResolvedValue({ id: 'media-id' }),
    },
  };
  const config = {
    getOrThrow: jest.fn((key: string) =>
      key === 'CLOUDINARY_CLOUD_NAME' ? cloudName : 'test-api-value',
    ),
  };
  const service = new MediaService(
    config as unknown as ConfigService,
    prisma as unknown as PrismaService,
  );
  cloudinaryApi.api.resource.mockResolvedValue({
    public_id: publicId,
    asset_folder: expectedFolder,
    secure_url: secureUrl,
    format: 'jpg',
    bytes: 1024,
  });
  return { service, prisma };
}

describe('MediaService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('rejects an asset outside the current user upload folder', async () => {
    const { service, prisma } = createService();
    cloudinaryApi.api.resource.mockResolvedValue({
      public_id: publicId,
      asset_folder: 'libbyapp/cover/someone-else',
      secure_url: secureUrl,
      format: 'jpg',
      bytes: 1024,
    });

    await expect(service.confirm(userId, validInput)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(prisma.mediaAsset.create).not.toHaveBeenCalled();
  });

  it('rejects a publication the creator does not own', async () => {
    const { service, prisma } = createService();
    prisma.publication.findFirst.mockResolvedValue(null);

    await expect(service.confirm(userId, validInput)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.publication.findFirst).toHaveBeenCalledWith({
      where: {
        id: publicationId,
        authors: { some: { author: { is: { userId } } } },
      },
      select: { id: true },
    });
    expect(prisma.mediaAsset.create).not.toHaveBeenCalled();
  });

  it('rejects a Cloudinary URL on a different hostname', async () => {
    const { service } = createService();

    await expect(
      service.confirm(userId, {
        ...validInput,
        secureUrl: `https://res.cloudinary.com.attacker.test/${cloudName}/${publicId}.jpg`,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(cloudinaryApi.api.resource).not.toHaveBeenCalled();
  });

  it('confirms the verified asset and persists provider-owned metadata', async () => {
    const { service, prisma } = createService();

    await expect(service.confirm(userId, validInput)).resolves.toEqual({
      id: 'media-id',
    });
    expect(cloudinaryApi.api.resource).toHaveBeenCalledWith(publicId, {
      resource_type: 'image',
    });
    expect(prisma.mediaAsset.create).toHaveBeenCalledWith({
      data: {
        publicationId,
        uploadedById: userId,
        role: MediaRole.COVER,
        url: secureUrl,
        provider: 'cloudinary',
        providerAssetId: publicId,
        mimeType: 'image/jpeg',
      },
    });
  });
});
