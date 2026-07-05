import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { FoldersService } from './folders.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('folders')
@UseGuards(JwtAuthGuard)
export class FoldersController {
  constructor(private folders: FoldersService) {}

  @Get()
  findAll() {
    return this.folders.findAll();
  }

  @Post()
  create(@Body() body: { name: string; sortOrder?: number }) {
    return this.folders.create(body);
  }

  @Patch(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() body: { name?: string; sortOrder?: number }) {
    return this.folders.update(id, body);
  }

  @Delete(':id')
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.folders.remove(id);
  }

  @Post('dialog/:dialogId/:folderId')
  addDialog(@Param('dialogId', ParseIntPipe) dialogId: number, @Param('folderId', ParseIntPipe) folderId: number) {
    return this.folders.addDialog(dialogId, folderId);
  }

  @Delete('dialog/:dialogId/:folderId')
  removeDialog(@Param('dialogId', ParseIntPipe) dialogId: number, @Param('folderId', ParseIntPipe) folderId: number) {
    return this.folders.removeDialog(dialogId, folderId);
  }
}
