import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit {
  private readonly logger = new Logger(PrismaService.name);
  public isDatabaseAvailable = false;

  async onModuleInit() {
    try {
      await this.$connect();
      this.isDatabaseAvailable = true;
    } catch (error) {
      this.logger.warn(
        `Prisma could not connect to the database. Continuing in demo mode. ${error instanceof Error ? error.message : String(error)}`
      );
      this.isDatabaseAvailable = false;
    }
  }
}
