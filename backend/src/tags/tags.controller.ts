import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { TagsService } from './tags.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('tags')
@UseGuards(JwtAuthGuard)
export class TagsController {
  constructor(private tags: TagsService) {}

  @Get()
  findAll() {
    return this.tags.findAll();
  }

  @Post()
  create(@Body() body: { name: string; color?: string }) {
    return this.tags.create(body);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: { name?: string; color?: string }) {
    return this.tags.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.tags.remove(id);
  }

  @Post('dialog/:dialogId/:tagId')
  attach(@Param('dialogId', ParseIntPipe) dialogId: number, @Param('tagId', ParseIntPipe) tagId: number) {
    return this.tags.attachToDialog(dialogId, tagId);
  }

  @Delete('dialog/:dialogId/:tagId')
  detach(@Param('dialogId', ParseIntPipe) dialogId: number, @Param('tagId', ParseIntPipe) tagId: number) {
    return this.tags.detachFromDialog(dialogId, tagId);
  }
}
