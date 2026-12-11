import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

/**
 * Local long-lived Nest: prefer DIRECT_URL (Supabase session :5432) so
 * today/remaining stay under ~1s. Vercel/serverless must keep the transaction
 * pooler (DATABASE_URL :6543) — session mode hits max clients and crashes
 * the function (FUNCTION_INVOCATION_FAILED).
 */
function prismaUrl(): string | undefined {
  const serverless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const raw = serverless
    ? process.env.DATABASE_URL
    : process.env.DIRECT_URL || process.env.DATABASE_URL;
  if (!raw || !serverless) return raw;
  // One Prisma connection per isolate — avoids pooler MaxClients storms on cold starts.
  try {
    const u = new URL(raw);
    if (!u.searchParams.has('connection_limit')) u.searchParams.set('connection_limit', '1');
    if (!u.searchParams.has('pool_timeout')) u.searchParams.set('pool_timeout', '10');
    return u.toString();
  } catch {
    return raw;
  }
}

function isTransientConnectError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return /P1001|P1017|Can't reach|ECONNRESET|ETIMEDOUT|ECONNREFUSED|ConnectionReset|server closed|Timed out|too many clients|MaxClients/i.test(
    msg,
  );
}

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly log = new Logger(PrismaService.name);

  constructor() {
    super({
      datasources: {
        db: {
          url: prismaUrl(),
        },
      },
    });
  }

  async onModuleInit(): Promise<void> {
    const attempts = process.env.VERCEL ? 4 : 1;
    let last: unknown;
    for (let i = 1; i <= attempts; i += 1) {
      try {
        await this.$connect();
        return;
      } catch (err) {
        last = err;
        if (!isTransientConnectError(err) || i === attempts) break;
        const waitMs = 250 * i;
        this.log.warn(`Prisma connect attempt ${i}/${attempts} failed; retrying in ${waitMs}ms`);
        await new Promise((r) => setTimeout(r, waitMs));
      }
    }
    throw last;
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
