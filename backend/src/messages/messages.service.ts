import { Injectable, NotFoundException, forwardRef, Inject } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MessengerService } from '../messenger/messenger.service';
import { DialogsService } from '../dialogs/dialogs.service';
import { EventsGateway } from '../events/events.gateway';
import { MessageDirection, MessageStatus } from '@prisma/client';

@Injectable()
export class MessagesService {
  constructor(
    private prisma: PrismaService,
    private messenger: MessengerService,
    private dialogs: DialogsService,
    private events: EventsGateway,
  ) {}

  // История переписки по диалогу
  async findByDialog(dialogId: number, limit = 100, before?: number) {
    const where: any = { dialogId };
    if (before) where.id = { lt: before };
    return this.prisma.message.findMany({
      where,
      include: {
        author: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
  }

  // Отправка сообщения от оператора — сохраняем и передаём в коннектор
  async sendFromOperator(dialogId: number, authorId: number, text: string, mediaUrl?: string) {
    const dialog = await this.prisma.dialog.findUnique({
      where: { id: dialogId },
      include: { channel: true, contact: true },
    });
    if (!dialog) throw new NotFoundException('Диалог не найден');

    // Создаём сообщение со статусом PENDING
    const message = await this.prisma.message.create({
      data: {
        dialogId,
        channelId: dialog.channelId,
        authorId,
        direction: MessageDirection.OUTBOUND,
        status: MessageStatus.PENDING,
        text,
        mediaUrl,
      },
      include: { author: { select: { id: true, fullName: true } } },
    });

    // Обновляем lastMessageAt
    await this.prisma.dialog.update({
      where: { id: dialogId },
      data: { lastMessageAt: new Date() },
    });

    // Пушим в WebSocket операторам
    this.events.emitNewMessage(message);

    // Передаём в коннектор канала (асинхронно — не блокируем ответ)
    this.messenger
      .sendOutbound(dialog.channel, dialog, message)
      .then(async (externalId) => {
        const updated = await this.prisma.message.update({
          where: { id: message.id },
          data: { status: MessageStatus.SENT, externalId: externalId ?? null },
          include: { author: { select: { id: true, fullName: true } } },
        });
        this.events.emitMessageUpdated(updated);
      })
      .catch(async (err) => {
        const updated = await this.prisma.message.update({
          where: { id: message.id },
          data: { status: MessageStatus.FAILED },
          include: { author: { select: { id: true, fullName: true } } },
        });
        this.events.emitMessageUpdated(updated);
      });

    return message;
  }

  // Приём входящего сообщения от коннектора (вызывается MessengerService)
  async receiveInbound(payload: {
    channelId: number;
    externalChatId: string;
    externalId?: string;
    text?: string;
    mediaUrl?: string;
    mediaType?: string;
    contact?: { name?: string; phone?: string; externalIds?: any };
  }) {
    // Находим/создаём диалог
    const dialog = await this.dialogs.findOrCreateByExternalChat(
      payload.channelId,
      payload.externalChatId,
      { name: payload.contact?.name, phone: payload.contact?.phone, externalIds: payload.contact?.externalIds },
    );

    // Дедупликация по externalId
    if (payload.externalId) {
      const existing = await this.prisma.message.findFirst({
        where: { externalId: payload.externalId, channelId: payload.channelId },
      });
      if (existing) return existing;
    }

    const message = await this.prisma.message.create({
      data: {
        dialogId: dialog.id,
        channelId: payload.channelId,
        direction: MessageDirection.INBOUND,
        status: MessageStatus.DELIVERED,
        externalId: payload.externalId,
        text: payload.text,
        mediaUrl: payload.mediaUrl,
        mediaType: payload.mediaType,
      },
      include: { author: { select: { id: true, fullName: true } } },
    });

    // Обновляем диалог
    await this.prisma.dialog.update({
      where: { id: dialog.id },
      data: {
        lastMessageAt: new Date(),
        unreadCount: { increment: 1 },
        status: 'PENDING',
      },
    });

    this.events.emitNewMessage(message);
    return message;
  }
}
