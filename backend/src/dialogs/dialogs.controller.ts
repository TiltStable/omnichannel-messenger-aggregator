import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { DialogsService } from './dialogs.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@Controller('dialogs')
@UseGuards(JwtAuthGuard)
export class DialogsController {
  constructor(private dialogs: DialogsService) {}

  @Get()
  findAll(
    @Query('channelId') channelId?: string,
    @Query('status') status?: string,
    @Query('tagId') tagId?: string,
    @Query('folderId') folderId?: string,
    @Query('assignedToMe') assignedToMe?: string,
    @Query('search') search?: string,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
    @CurrentUser() user?: any,
  ) {
    return this.dialogs.findAll({
      channelId: channelId ? Number(channelId) : undefined,
      status,
      tagId: tagId ? Number(tagId) : undefined,
      folderId: folderId ? Number(folderId) : undefined,
      assignedUserId: assignedToMe === 'true' ? user?.id : undefined,
      search,
      limit: limit ? Number(limit) : undefined,
      offset: offset ? Number(offset) : undefined,
    });
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.dialogs.findOne(id);
  }

  @Post(':id/read')
  markRead(@Param('id', ParseIntPipe) id: number) {
    return this.dialogs.markRead(id);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: { title?: string; status?: string }) {
    return this.dialogs.update(id, body);
  }

  @Post(':id/assign')
  assign(@Param('id', ParseIntPipe) id: number, @Body() body: { userId: number }) {
    return this.dialogs.assign(id, body.userId);
  }

  @Post(':id/unassign')
  unassign(@Param('id', ParseIntPipe) id: number, @Body() body: { userId: number }) {
    return this.dialogs.unassign(id, body.userId);
  }
}
