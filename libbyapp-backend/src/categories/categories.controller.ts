import { Controller, Get, Query } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { PaginationDto } from '../common/pagination.dto';
import { CategoriesService } from '../common/categories.service';

@ApiTags('categories')
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @ApiOperation({ summary: 'List publication categories' })
  list(@Query() query: PaginationDto) {
    return this.categories.list(query);
  }
}
