// GET /api/public : réglages publics, logements libres et nom des locataires.
import { sql, schema, getConfig, send, fail } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'method' });
  try {
    await schema();
    const cfg = await getConfig(false);
    const libres = await sql`SELECT id, loyer, note FROM logements WHERE statut = 'libre' ORDER BY id`;
    const occ = await sql`SELECT id, locataire FROM logements WHERE statut = 'occupe'`;
    const noms = {};
    for (const o of occ) { const n = String(o.locataire || '').trim().replace(/\s+/g, ' '); if (n) noms[o.id] = n; }
    send(res, 200, { cfg, libres, noms });
  } catch (e) { fail(res, e); }
}
