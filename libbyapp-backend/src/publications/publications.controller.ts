import { Controller, Get, Param, Query, Res } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { PublicationListItemDto } from './dto/publication-list-item.dto';
import { PublicationQueryDto } from './dto/publication-query.dto';
import { PublicationsService } from './publications.service';

@ApiTags('publications')
@Controller('publications')
export class PublicationsController {
  constructor(private readonly publications: PublicationsService) {}

  @Get()
  @ApiOperation({ summary: 'Search published works with pagination and filters' })
  @ApiOkResponse({ type: PublicationListItemDto, isArray: true })
  async list(
    @Query() query: PublicationQueryDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.publications.list(query);
    response.setHeader('X-Total-Count', result.meta.total);
    response.setHeader('X-Page', result.meta.page);
    response.setHeader('X-Page-Size', result.meta.limit);
    response.setHeader('X-Total-Pages', result.meta.totalPages);
    return result.data;
  }

  @Get(':identifier')
  find(@Param('identifier') identifier: string) {
    return this.publications.findBySlugOrId(identifier);
  }
}
