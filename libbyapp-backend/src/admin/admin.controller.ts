import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AuthGuard, type AuthenticatedUser } from '../common/auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import { PaginationDto } from '../common/pagination.dto';
import { Roles } from '../common/roles.decorator';
import { RolesGuard } from '../common/roles.guard';
import { AdminService } from './admin.service';

@ApiTags('admin')
@ApiBearerAuth()
@UseGuards(AuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin')
export class AdminController {
  constructor(private readonly admin: AdminService) {}

  @Get('analytics')
  analytics() {
    return this.admin.analytics();
  }

  @Get('reports')
  listReports() {
    return this.admin.listReports();
  }

  @Get('users')
  @ApiOperation({ summary: 'List users for role management' })
  listUsers(@Query() query: PaginationDto) {
    return this.admin.listUsers(query);
  }

  @Patch('users/:id/promote-author')
  @ApiOperation({ summary: 'Promote a reader to author' })
  promoteAuthor(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.admin.promoteAuthor(id, actor.sub);
  }

  @Patch('users/:id/revoke-author')
  @ApiOperation({ summary: 'Revoke the author role' })
  revokeAuthor(
    @Param('id', new ParseUUIDPipe()) id: string,
    @CurrentUser() actor: AuthenticatedUser,
  ) {
    return this.admin.revokeAuthor(id, actor.sub);
  }

  @Post('users/:id/suspend')
  @ApiOperation({ summary: 'Suspend a user and revoke sessions' })
  suspendUser(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.admin.suspendUser(id);
  }

  @Post('publications/:id/remove')
  @ApiOperation({ summary: 'Remove a publication from public access' })
  removePublication(@Param('id', new ParseUUIDPipe()) id: string) {
    return this.admin.removePublication(id);
  }
}
