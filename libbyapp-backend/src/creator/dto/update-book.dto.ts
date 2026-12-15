import {
  IsEnum,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { PublicationAccess } from '@prisma/client';

export class UpdateBookDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(300)
  title?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  subtitle?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(10000)
  description?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  languageCode?: string;

  @IsOptional()
  @IsString()
  @MaxLength(17)
  isbn?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  pageCount?: number | null;

  @IsOptional()
  @IsEnum(PublicationAccess)
  access?: PublicationAccess;

  @IsOptional()
  @IsInt()
  @Min(0)
  priceMinor?: number | null;

  @IsOptional()
  @Matches(/^[A-Z]{3}$/)
  currency?: string | null;
}
