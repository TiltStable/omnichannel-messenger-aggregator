import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class ChannelsService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.channel.findMany({
      orderBy: { type: 'asc' },
      include: { _count: { select: { dialogs: true } } },
    });
  }

  findOne(id: number) {
    return this.prisma.channel.findUnique({ where: { id } });
  }

  // Включение/выключение канала и смена режима подключения
  async update(id: number, data: { status?: any; mode?: any; name?: string; credentials?: any; externalId?: string }) {
    const channel = await this.prisma.channel.findUnique({ where: { id } });
    if (!channel) throw new NotFoundException('Канал не найден');
    return this.prisma.channel.update({ where: { id }, data });
  }

  // По типу канала (используется коннекторами)
  findByType(type: string) {
    return this.prisma.channel.findMany({ where: { type: type as any, status: 'ACTIVE' } });
  }
}
