import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { ALLOW_LIMITED_ACCOUNT_KEY } from '../../../common/decorators/allow-limited-account.decorator';
import type { RequestUser } from '../../../common/decorators/current-user.decorator';
import { IS_PUBLIC_KEY } from '../../../common/decorators/public.decorator';

@Injectable()
export class ActiveAccountGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const allowLimited = this.reflector.getAllAndOverride<boolean>(ALLOW_LIMITED_ACCOUNT_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (allowLimited) return true;

    const req = context.switchToHttp().getRequest<{ user?: RequestUser }>();
    const user = req.user;
    if (!user) return true;

    if (user.status === 'SUSPENDED') {
      throw new ForbiddenException({ code: 'SUSPENDED', message: 'Account suspended' });
    }
    if (user.status === 'PENDING') {
      throw new ForbiddenException({
        code: 'AWAITING_APPROVAL',
        message: 'Account awaiting admin approval',
      });
    }

    return true;
  }
}
