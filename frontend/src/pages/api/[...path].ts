import type { NextApiRequest, NextApiResponse } from 'next';

// Express conserva validación, cookies, permisos y rutas /api en el mismo dominio.
export const config = { api: { bodyParser: false, externalResolver: true } };
export const maxDuration = 60;
export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  try {
    const { getApp } = await import('../../../../backend/dist/runtime.js');
    const app = await getApp();
    app(req as any, res as any);
  } catch {
    res.status(503).json({ message: 'El servicio no está disponible temporalmente' });
  }
}
