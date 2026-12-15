import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import type { AuthenticatedUser } from '../common/auth.guard';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UsersService } from './users.service';

@ApiTags('users')
@ApiBearerAuth()
@UseGuards(AuthGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get the authenticated user profile' })
  getMe(@CurrentUser() user: AuthenticatedUser) {
    return this.users.getMe(user.sub);
  }

  @Patch('me/profile')
  updateProfile(
    @CurrentUser() user: AuthenticatedUser,
    @Body() input: UpdateProfileDto,
  ) {
    return this.users.updateProfile(user.sub, input);
  }

  @Post(':id/follow')
  follow(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) userId: string,
  ) {
    return this.users.follow(user.sub, userId);
  }

  @Delete(':id/follow')
  unfollow(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', new ParseUUIDPipe()) userId: string,
  ) {
    return this.users.unfollow(user.sub, userId);
  }

  @Delete('me')
  @ApiOperation({ summary: 'Delete or deactivate the authenticated account' })
  deleteMe(@CurrentUser() user: AuthenticatedUser) {
    return this.users.deleteMe(user.sub);
  }
}
