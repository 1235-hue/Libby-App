import { Controller, Get, Param, ParseUUIDPipe, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { OptionalAuthGuard } from '../common/optional-auth.guard';
import { AuthenticatedUser } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { RecommendationsService } from './recommendations.service';

@ApiTags('recommendations')
@Controller('recommendations')
export class RecommendationsController {
  constructor(private readonly recommendations: RecommendationsService) {}

  @Get('for-you')
  @UseGuards(OptionalAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Personalized or cold-start recommendations' })
  forYou(@CurrentUser() user?: AuthenticatedUser) {
    return this.recommendations.forYou(user?.sub);
  }

  @Get('trending')
  @ApiOperation({ summary: 'Popular published works' })
  trending() {
    return this.recommendations.trending();
  }

  @Get('similar/:publicationId')
  @ApiOperation({ summary: 'Similar works by shared authors or categories' })
  similar(@Param('publicationId', new ParseUUIDPipe()) publicationId: string) {
    return this.recommendations.similar(publicationId);
  }

  @Get('by-author/:authorId')
  @ApiOperation({ summary: 'Published works from an author' })
  byAuthor(@Param('authorId', new ParseUUIDPipe()) authorId: string) {
    return this.recommendations.byAuthor(authorId);
  }
}
