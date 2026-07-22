import { Injectable, CanActivate, ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Role } from '@prisma/client';

/**
 * Enforces multi-tenant isolation. Any route with an `:organizationId` path
 * param is checked against the caller's own organizationId, UNLESS the
 * caller is PLATFORM_OWNER (who is allowed to cross tenants deliberately).
 *
 * This guard is defense-in-depth: services should ALSO always filter by
 * organizationId in their Prisma queries. Never rely on this guard alone.
 */
@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const user = request.user;
    const paramOrgId = request.params?.organizationId;

    if (!user) throw new ForbiddenException('No authenticated user found');
    if (user.role === Role.PLATFORM_OWNER) return true;

    if (paramOrgId && paramOrgId !== user.organizationId) {
      throw new ForbiddenException('You do not have access to this organization');
    }
    return true;
  }
}
