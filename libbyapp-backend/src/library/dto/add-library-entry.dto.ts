import { IsUUID } from 'class-validator';

export class AddLibraryEntryDto {
  @IsUUID()
  publicationId!: string;
}
