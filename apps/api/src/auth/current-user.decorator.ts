import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { PublicUser } from './auth.types';

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): PublicUser => ctx.switchToHttp().getRequest().user,
);
