import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    await this.$connect();
  }

  async onModuleDestroy() {
    await this.$disconnect();
  }

  /**
   * Convenience helper enforcing tenant isolation at the query layer.
   * Every repository-style call for tenant-scoped models should pass
   * through here (or manually AND organizationId into the where clause)
   * so a bug in one module can never leak another organization's rows.
   */
  scopedWhere<T extends Record<string, any>>(organizationId: string, where: T = {} as T) {
    return { ...where, organizationId };
  }
}
