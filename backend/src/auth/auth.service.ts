import { Injectable, UnauthorizedException, Logger } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto } from './dto';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Неверный email или пароль');
    }
    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Неверный email или пароль');
    }

    return this.issueTokens(user.id, user.email, user.fullName, user.role);
  }

  async refresh(refreshToken: string) {
    const session = await this.prisma.session.findUnique({
      where: { refreshToken },
      include: { user: true },
    });
    if (!session || session.expiresAt < new Date() || !session.user.isActive) {
      throw new UnauthorizedException('Сессия устарела, войдите снова');
    }
    // Ротация refresh-токена
    await this.prisma.session.delete({ where: { id: session.id } });
    return this.issueTokens(session.user.id, session.user.email, session.user.fullName, session.user.role);
  }

  async logout(refreshToken: string) {
    if (refreshToken) {
      await this.prisma.session.deleteMany({ where: { refreshToken } });
    }
    return { ok: true };
  }

  private async issueTokens(userId: number, email: string, fullName: string, role: string) {
    const payload = { sub: userId, email, role };
    const accessToken = this.jwt.sign(payload);
    const refreshToken = crypto.randomBytes(40).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 дней
    await this.prisma.session.create({
      data: { userId, refreshToken, expiresAt },
    });
    await this.logAction(userId, 'LOGIN');
    return { accessToken, refreshToken, user: { id: userId, email, fullName, role } };
  }

  async logAction(userId: number | null, action: string, details?: any) {
    try {
      await this.prisma.activityLog.create({
        data: { userId, action, details: details ?? undefined },
      });
    } catch (e) {
      this.logger.warn(`Не удалось записать лог активности: ${action}`);
    }
  }
}
