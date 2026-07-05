import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SearchService {
  constructor(private prisma: PrismaService) {}

  // Глобальный поиск по клиентам (имя, телефон) и по содержимому переписки
  async global(query: string) {
    const q = query.trim();
    if (!q) return { contacts: [], dialogs: [], messages: [] };

    // 1) Контакты: по имени и телефону
    const contacts = await this.prisma.contact.findMany({
      where: {
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { phone: { contains: q } },
        ],
      },
      take: 20,
    });

    // 2) Диалоги: по title, имени и телефону контакта
    const dialogs = await this.prisma.dialog.findMany({
      where: {
        OR: [
          { title: { contains: q, mode: 'insensitive' } },
          { contact: { name: { contains: q, mode: 'insensitive' } } },
          { contact: { phone: { contains: q } } },
        ],
      },
      include: { channel: true, contact: true },
      take: 20,
    });

    // 3) Сообщения: по содержимому текста
    const messages = await this.prisma.message.findMany({
      where: { text: { contains: q, mode: 'insensitive' } },
      include: {
        dialog: { include: { contact: true, channel: true } },
        author: { select: { id: true, fullName: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 30,
    });

    return { contacts, dialogs, messages };
  }
}
