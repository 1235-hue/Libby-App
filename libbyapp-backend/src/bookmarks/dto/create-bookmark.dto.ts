import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class CreateBookmarkDto {
  @IsUUID()
  publicationId!: string;

  @IsOptional()
  @IsUUID()
  chapterId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  locator?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  label?: string;
}
