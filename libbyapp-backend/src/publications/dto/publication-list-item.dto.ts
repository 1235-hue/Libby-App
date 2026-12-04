import { ApiProperty } from '@nestjs/swagger';

export class PublicationListItemDto {
  @ApiProperty({ description: 'Stable publication slug used by the reader UI' })
  id!: string;

  @ApiProperty()
  title!: string;

  @ApiProperty()
  author!: string;

  @ApiProperty()
  authorId!: string;

  @ApiProperty({ enum: ['Book', 'Article', 'Research'] })
  kind!: 'Book' | 'Article' | 'Research';

  @ApiProperty()
  category!: string;

  @ApiProperty({ description: 'Human-readable language name' })
  language!: string;

  @ApiProperty({ description: 'Estimated reading duration in minutes' })
  minutes!: number;

  @ApiProperty({ enum: ['Free', 'Premium'] })
  price!: 'Free' | 'Premium';

  @ApiProperty()
  description!: string;

  @ApiProperty({ description: 'Cover URL, or an empty string when unavailable' })
  cover!: string;
}
