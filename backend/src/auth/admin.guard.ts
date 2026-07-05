import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';

// Guard, ограничивающий доступ только для роли ADMIN
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    if (!user || user.role !== 'ADMIN') {
      throw new ForbiddenException('Требуются права администратора');
    }
    return true;
  }
}
