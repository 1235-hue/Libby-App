import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export enum MediaPurpose {
  COVER = 'COVER',
  AVATAR = 'AVATAR',
  THUMBNAIL = 'THUMBNAIL',
  ARTICLE = 'ARTICLE',
  ATTACHMENT = 'ATTACHMENT',
}

export class MediaSignatureDto {
  @IsEnum(MediaPurpose)
  purpose!: MediaPurpose;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  publicIdPrefix?: string;
}
