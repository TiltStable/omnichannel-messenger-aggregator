import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class FoldersService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.folder.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { dialogs: true } } },
    });
  }

  create(data: { name: string; sortOrder?: number }) {
    return this.prisma.folder.create({ data: { name: data.name, sortOrder: data.sortOrder ?? 0 } });
  }

  async update(id: number, data: { name?: string; sortOrder?: number }) {
    await this.prisma.folder.findUniqueOrThrow({ where: { id } }).catch(() => {
      throw new NotFoundException('Папка не найдена');
    });
    return this.prisma.folder.update({ where: { id }, data });
  }

  async remove(id: number) {
    return this.prisma.folder.delete({ where: { id } });
  }

  // Добавить диалог в папку
  addDialog(dialogId: number, folderId: number) {
    return this.prisma.dialogFolderItem.upsert({
      where: { dialogId_folderId: { dialogId, folderId } },
      update: {},
      create: { dialogId, folderId },
    });
  }

  removeDialog(dialogId: number, folderId: number) {
    return this.prisma.dialogFolderItem.deleteMany({ where: { dialogId, folderId } });
  }
}
