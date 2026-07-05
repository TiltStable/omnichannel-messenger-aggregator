import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TagsService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.tag.findMany({ orderBy: { name: 'asc' }, include: { _count: { select: { dialogs: true } } } });
  }

  create(data: { name: string; color?: string }) {
    return this.prisma.tag.create({ data: { name: data.name, color: data.color || '#3b82f6' } });
  }

  async update(id: number, data: { name?: string; color?: string }) {
    await this.prisma.tag.findUniqueOrThrow({ where: { id } }).catch(() => {
      throw new NotFoundException('Ярлык не найден');
    });
    return this.prisma.tag.update({ where: { id }, data });
  }

  async remove(id: number) {
    return this.prisma.tag.delete({ where: { id } });
  }

  // Навесить ярлык на диалог
  attachToDialog(dialogId: number, tagId: number) {
    return this.prisma.dialogTag.upsert({
      where: { dialogId_tagId: { dialogId, tagId } },
      update: {},
      create: { dialogId, tagId },
    });
  }

  detachFromDialog(dialogId: number, tagId: number) {
    return this.prisma.dialogTag.deleteMany({ where: { dialogId, tagId } });
  }
}
