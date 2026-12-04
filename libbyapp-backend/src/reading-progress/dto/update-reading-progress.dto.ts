import { Type } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export class UpdateReadingProgressDto {
  @IsOptional()
  @IsUUID()
  currentChapterId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  currentPage?: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  percentComplete!: number;
}
