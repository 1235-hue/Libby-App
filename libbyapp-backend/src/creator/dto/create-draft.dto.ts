import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { PublicationType } from '@prisma/client';

export class CreateDraftDto {
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  title!: string;

  @IsOptional()
  @IsString()
  body?: string;

  @IsOptional()
  @IsEnum(PublicationType)
  type?: PublicationType;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  languageCode?: string;
}
