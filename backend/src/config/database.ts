import { PrismaClient } from '@prisma/client';
export async function databaseClient() {
  if (process.env.DB_FLAVOR === 'tidb') {
    const { PrismaTiDBCloud } = await import('@tidbcloud/prisma-adapter');
    return new PrismaClient({ adapter: new PrismaTiDBCloud({ url: process.env.DATABASE_URL! }) });
  }
  return new PrismaClient();
}
