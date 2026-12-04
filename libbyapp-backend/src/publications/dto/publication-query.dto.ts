import { Transform, Type } from 'class-transformer';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';
import { PaginationDto } from '../../common/pagination.dto';
import { PublicationType } from '../../common/prisma-enums';

export class PublicationQueryDto extends PaginationDto {
  @IsOptional()
  @IsEnum(PublicationType)
  type?: PublicationType;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(16)
  language?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(120)
  category?: string;
}
