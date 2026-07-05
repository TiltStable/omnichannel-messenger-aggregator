import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class DialogsService {
  constructor(private prisma: PrismaService) {}

  // Список диалогов с фильтрами и сортировкой
  async findAll(params: {
    channelId?: number;
    status?: string;
    tagId?: number;
    folderId?: number;
    assignedUserId?: number;
    search?: string;
    limit?: number;
    offset?: number;
  } = {}) {
    const where: Prisma.DialogWhereInput = {};
    if (params.channelId) where.channelId = params.channelId;
    if (params.status) where.status = params.status as any;
    if (params.assignedUserId) where.assignments = { some: { userId: params.assignedUserId } };
    if (params.tagId) where.tags = { some: { tagId: params.tagId } };
    if (params.folderId) where.folders = { some: { folderId: params.folderId } };
    if (params.search) {
      where.OR = [
        { title: { contains: params.search, mode: 'insensitive' } },
        { contact: { name: { contains: params.search, mode: 'insensitive' } } },
        { contact: { phone: { contains: params.search } } },
      ];
    }

    const dialogs = await this.prisma.dialog.findMany({
      where,
      include: {
        channel: true,
        contact: true,
        tags: { include: { tag: true } },
        folders: { include: { folder: true } },
        assignments: { include: { user: { select: { id: true, fullName: true } } } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
        },
      },
      orderBy: { lastMessageAt: 'desc' },
      take: params.limit || 100,
      skip: params.offset || 0,
    });

    return dialogs;
  }

  async findOne(id: number) {
    const dialog = await this.prisma.dialog.findUnique({
      where: { id },
      include: {
        channel: true,
        contact: true,
        tags: { include: { tag: true } },
        folders: { include: { folder: true } },
        assignments: { include: { user: { select: { id: true, fullName: true } } } },
      },
    });
    if (!dialog) throw new NotFoundException('Диалог не найден');
    return dialog;
  }

  // Сброс счётчика непрочитанных
  async markRead(id: number) {
    return this.prisma.dialog.update({
      where: { id },
      data: { unreadCount: 0 },
    });
  }

  async update(id: number, data: { title?: string; status?: any }) {
    return this.prisma.dialog.update({ where: { id }, data });
  }

  // Назначение оператора на диалог
  async assign(dialogId: number, userId: number) {
    return this.prisma.dialogAssignment.upsert({
      where: { dialogId_userId: { dialogId, userId } },
      update: {},
      create: { dialogId, userId },
    });
  }

  async unassign(dialogId: number, userId: number) {
    return this.prisma.dialogAssignment.deleteMany({ where: { dialogId, userId } });
  }

  // Поиск/создание диалога по каналу + внешнему chatId (для входящих сообщений коннекторов)
  async findOrCreateByExternalChat(channelId: number, externalChatId: string, contactData?: any) {
    let dialog = await this.prisma.dialog.findFirst({
      where: { channelId, externalChatId },
    });

    if (dialog) return dialog;

    // Создаём контакт, если данных нет
    let contactId = contactData?.contactId;
    if (!contactId) {
      const contact = await this.prisma.contact.create({
        data: {
          name: contactData?.name || 'Новый клиент',
          phone: contactData?.phone,
          externalIds: contactData?.externalIds || {},
        },
      });
      contactId = contact.id;
    }

    return this.prisma.dialog.create({
      data: {
        channelId,
        contactId,
        externalChatId,
        title: contactData?.title,
      },
      include: { channel: true, contact: true },
    });
  }
}
