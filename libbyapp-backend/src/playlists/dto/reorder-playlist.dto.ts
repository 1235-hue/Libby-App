import { ArrayUnique, IsArray, IsUUID } from 'class-validator';

export class ReorderPlaylistDto {
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  publicationIds!: string[];
}
