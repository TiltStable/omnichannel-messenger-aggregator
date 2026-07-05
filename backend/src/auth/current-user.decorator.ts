import { createParamDecorator, ExecutionContext } from '@nestjs/common';

// Достаёт текущего пользователя из request (после JwtAuthGuard)
export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext) => {
  const request = ctx.switchToHttp().getRequest();
  return request.user;
});
