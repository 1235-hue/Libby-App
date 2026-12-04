import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { prisma } from './db';

@Injectable()
export class PrismaService implements OnModuleDestroy {
  /** The Prisma ORM 8 client: read `client.orm.public.<Model>`. */
  readonly client = prisma;

  get orm() {
    return this.client.orm;
  }

  async onModuleDestroy(): Promise<void> {
    await this.client.close();
  }
}
