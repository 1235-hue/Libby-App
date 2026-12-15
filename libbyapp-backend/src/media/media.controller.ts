import { Body, Controller, Delete, Param, ParseUUIDPipe, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard, type AuthenticatedUser } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { MediaConfirmDto } from './dto/media-confirm.dto';
import { MediaSignatureDto } from './dto/media-signature.dto';
import { MediaService } from './media.service';

@ApiTags('media')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('media')
export class MediaController {
  constructor(private readonly media: MediaService) {}

  @Post('signature')
  @ApiOperation({ summary: 'Create a signed Cloudinary upload' })
  signature(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: MediaSignatureDto,
  ) {
    return this.media.createSignature(user.sub, input);
  }

  @Post('confirm')
  @ApiOperation({ summary: 'Persist metadata after a Cloudinary upload' })
  confirm(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: MediaConfirmDto,
  ) {
    return this.media.confirm(user.sub, input);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Delete uploaded media owned by the current user' })
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) id: string,
  ) {
    return this.media.remove(user.sub, id);
  }
}
