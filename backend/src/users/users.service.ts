import { Injectable, ConflictException, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { CreateUserDto, UpdateUserDto } from '../auth/dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  findAll() {
    return this.prisma.user.findMany({
      select: { id: true, email: true, fullName: true, role: true, isActive: true, createdAt: true, updatedAt: true },
      orderBy: { id: 'asc' },
    });
  }

  findOne(id: number) {
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, email: true, fullName: true, role: true, isActive: true, createdAt: true },
    });
  }

  findByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  // Создание пользователя (админ)
  async create(dto: CreateUserDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Пользователь с таким email уже существует');
    const passwordHash = await bcrypt.hash(dto.password, 10);
    return this.prisma.user.create({
      data: {
        email: dto.email,
        passwordHash,
        fullName: dto.fullName,
        role: (dto.role as any) || 'OPERATOR',
      },
      select: { id: true, email: true, fullName: true, role: true, isActive: true, createdAt: true },
    });
  }

  // Обновление пользователя
  async update(id: number, dto: UpdateUserDto) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Пользователь не найден');

    // Защита: нельзя лишить последнего активного администратора прав или отключить его.
    // Проверяем с downgrade роли ADMIN -> OPERATOR и/или блокировкой isActive.
    const isLosingAdmin =
      existing.role === 'ADMIN' &&
      ((dto.role && dto.role !== 'ADMIN') || (typeof dto.isActive === 'boolean' && !dto.isActive));
    if (isLosingAdmin) {
      const adminCount = await this.prisma.user.count({ where: { role: 'ADMIN', isActive: true } });
      if (adminCount <= 1) {
        throw new ConflictException(
          'Нельзя лишить прав или отключить последнего активного администратора',
        );
      }
    }

    const data: any = {};
    if (dto.email) data.email = dto.email;
    if (dto.fullName) data.fullName = dto.fullName;
    if (dto.role) data.role = dto.role;
    if (typeof dto.isActive === 'boolean') data.isActive = dto.isActive;
    if (dto.password) data.passwordHash = await bcrypt.hash(dto.password, 10);
    return this.prisma.user.update({
      where: { id },
      data,
      select: { id: true, email: true, fullName: true, role: true, isActive: true, createdAt: true },
    });
  }

  // Удаление пользователя (с защитой последнего админа)
  async remove(id: number) {
    const existing = await this.prisma.user.findUnique({ where: { id } });
    if (!existing) throw new NotFoundException('Пользователь не найден');
    if (existing.role === 'ADMIN') {
      const adminCount = await this.prisma.user.count({ where: { role: 'ADMIN', isActive: true } });
      if (adminCount <= 1) throw new ConflictException('Нельзя удалить последнего администратора');
    }
    await this.prisma.user.delete({ where: { id } });
    return { ok: true };
  }
}
