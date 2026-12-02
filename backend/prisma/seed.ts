import 'dotenv/config';
import { databaseClient } from '../src/config/database.js';
import { seedData } from '../src/config/seed-data.js';
const db = await databaseClient();
try {
  if (await db.user.count()) throw new Error('La base ya contiene usuarios. No se sobrescribirá.');
  const data = await seedData();
  if (process.env.SEED_DISABLE_DEMO_USERS === '1')
    for (const user of data.users) user.active = false;
  await db.$transaction(
    async (tx) => {
      for (const [table, model] of [
        ['users', 'user'],
        ['categories', 'category'],
        ['suppliers', 'supplier'],
        ['customers', 'customer'],
        ['products', 'product'],
        ['lots', 'inventoryLot'],
        ['movements', 'inventoryMovement'],
        ['purchases', 'purchase'],
        ['purchaseItems', 'purchaseItem'],
        ['renewals', 'renewal'],
        ['settings', 'setting'],
      ] as const)
        if (data[table].length) await (tx as any)[model].createMany({ data: data[table] });
    },
    {
      timeout: 90000,
      isolationLevel: process.env.DB_FLAVOR === 'tidb' ? 'ReadCommitted' : 'Serializable',
    },
  );
  console.log(
    'Catálogo de demostración creado. Cuentas demo ' +
      (process.env.SEED_DISABLE_DEMO_USERS === '1'
        ? 'desactivadas.'
        : 'activadas solo para desarrollo.'),
  );
} finally {
  await db.$disconnect();
}
