import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, UseGuards } from '@nestjs/common';
import { MessagesService } from './messages.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

@Controller('messages')
@UseGuards(JwtAuthGuard)
export class MessagesController {
  constructor(private messages: MessagesService) {}

  // История переписки по диалогу (с пагинацией)
  @Get('dialog/:dialogId')
  findByDialog(
    @Param('dialogId', ParseIntPipe) dialogId: number,
    @Query('limit') limit?: string,
    @Query('before') before?: string,
  ) {
    return this.messages.findByDialog(dialogId, limit ? Number(limit) : 100, before ? Number(before) : undefined);
  }

  // Отправка сообщения оператором
  @Post('dialog/:dialogId')
  send(
    @Param('dialogId', ParseIntPipe) dialogId: number,
    @Body() body: { text: string; mediaUrl?: string },
    @CurrentUser() user: any,
  ) {
    return this.messages.sendFromOperator(dialogId, user.id, body.text, body.mediaUrl);
  }
}
