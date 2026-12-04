import { Controller, Get, Param, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaginationDto } from '../common/pagination.dto';
import { AuthorsService } from './authors.service';

@ApiTags('authors')
@Controller('authors')
export class AuthorsController {
  constructor(private readonly authors: AuthorsService) {}

  @Get()
  @ApiOperation({ summary: 'Search authors' })
  list(@Query() query: PaginationDto) {
    return this.authors.list(query);
  }

  @Get(':slug')
  find(@Param('slug') slug: string) {
    return this.authors.findBySlug(slug);
  }
}
65TUP