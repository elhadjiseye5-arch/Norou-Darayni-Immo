// GET /api/public : réglages publics + logements libres.
import { sql, schema, getConfig, send, fail } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'method' });
  try {
    await schema();
    const cfg = await getConfig(false);
    const libres = await sql`SELECT id, loyer, note FROM logements WHERE statut = 'libre' ORDER BY id`;
    res.setHeader('Cache-Control', 'no-store');
    send(res, 200, { cfg, libres });
  } catch (e) { fail(res, e); }
}
