import { IsEnum, IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';
import { MediaPurpose } from './media-signature.dto';

export class MediaConfirmDto {
  @IsEnum(MediaPurpose)
  purpose!: MediaPurpose;

  @IsString()
  @MaxLength(255)
  publicId!: string;

  @IsUrl({ require_protocol: true })
  @MaxLength(2048)
  secureUrl!: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  mimeType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  format?: string;

  @IsOptional()
  @IsString()
  @MaxLength(36)
  publicationId?: string;
}
