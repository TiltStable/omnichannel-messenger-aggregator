import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TemplatesService {
  constructor(private prisma: PrismaService) {}

  findAll(search?: string, category?: string) {
    const where: any = {};
    if (category) where.category = category;
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { body: { contains: search, mode: 'insensitive' } },
        { shortcut: { contains: search, mode: 'insensitive' } },
      ];
    }
    return this.prisma.template.findMany({ where, orderBy: { title: 'asc' } });
  }

  // Список уникальных категорий (для группировки в UI)
  async categories() {
    const rows = await this.prisma.template.findMany({
      where: { NOT: { category: null } },
      select: { category: true },
      distinct: ['category'],
    });
    return rows.map((r) => r.category);
  }

  create(data: { title: string; body: string; category?: string; shortcut?: string }) {
    return this.prisma.template.create({ data });
  }

  async update(id: number, data: { title?: string; body?: string; category?: string; shortcut?: string }) {
    await this.prisma.template.findUniqueOrThrow({ where: { id } }).catch(() => {
      throw new NotFoundException('Шаблон не найден');
    });
    return this.prisma.template.update({ where: { id }, data });
  }

  async remove(id: number) {
    return this.prisma.template.delete({ where: { id } });
  }

  // Подстановка переменных {{name}} {{phone}} в шаблон перед отправкой
  render(body: string, vars: Record<string, string | undefined>) {
    return body.replace(/\{\{\s*(\w+)\s*\}\}/g, (_m, key) => vars[key] ?? '');
  }
}
