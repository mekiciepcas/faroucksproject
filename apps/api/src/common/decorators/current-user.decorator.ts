import { ExecutionContext, createParamDecorator } from '@nestjs/common';
import type { Request } from 'express';

export interface RequestUser {
  id: string;
  email: string;
  role: 'MEMBER' | 'VERIFIED' | 'ADMIN';
  status: 'PENDING' | 'ACTIVE' | 'SUSPENDED';
}

export const CurrentUser = createParamDecorator((_data: unknown, ctx: ExecutionContext): RequestUser => {
  const req = ctx.switchToHttp().getRequest<Request & { user?: RequestUser }>();
  return req.user as RequestUser;
});
