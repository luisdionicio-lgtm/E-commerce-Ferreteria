import { randomUUID } from 'node:crypto';
import type { Row, Unit } from '../../shared/types.js';

// La identidad se vincula por userId, nunca por coincidencia de un correo de contacto.
export async function ensureCustomer(
  u: Unit,
  user: Row,
  contact?: { phone?: string; address?: string },
) {
  const existing = (await u.all('customers')).find((customer) => customer.userId === user.id);
  if (!existing && user.role !== 'CUSTOMER') return null;
  if (existing) {
    const patch: Record<string, string> = {};
    if (contact?.phone?.trim()) patch.phone = contact.phone.trim();
    if (contact?.address?.trim()) patch.address = contact.address.trim();
    return Object.keys(patch).length ? u.update('customers', existing.id, patch) : existing;
  }
  return u.create('customers', {
    id: randomUUID(),
    userId: user.id,
    name: user.name,
    email: user.email,
    document: '',
    phone: contact?.phone?.trim() || '',
    address: contact?.address?.trim() || '',
    active: user.active,
  });
}

export async function customerDirectory(u: Unit) {
  const orders = await u.all('orders');
  return (await u.all('customers')).map((customer) => ({
    ...customer,
    orders: customer.userId
      ? orders
          .filter((order) => order.userId === customer.userId)
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
          .map(({ id, createdAt, status, total }) => ({ id, createdAt, status, total }))
      : [],
  }));
}
