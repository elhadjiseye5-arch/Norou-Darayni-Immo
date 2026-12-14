// GET /api/public : réglages publics, logements libres et noms courts des locataires.
import { sql, schema, getConfig, send, fail } from './_lib.js';

// « Moussa Diop » devient « Moussa D. » : le locataire se reconnaît, sans afficher son nom complet à tout le monde.
function nomCourt(nom) {
  const m = String(nom || '').trim().split(/\s+/).filter(Boolean);
  if (!m.length) return '';
  return m.length === 1 ? m[0] : m[0] + ' ' + m[m.length - 1][0].toUpperCase() + '.';
}

export default async function handler(req, res) {
  if (req.method !== 'GET') return send(res, 405, { error: 'method' });
  try {
    await schema();
    const cfg = await getConfig(false);
    const libres = await sql`SELECT id, loyer, note FROM logements WHERE statut = 'libre' ORDER BY id`;
    const occ = await sql`SELECT id, locataire FROM logements WHERE statut = 'occupe'`;
    const noms = {};
    for (const o of occ) { const n = nomCourt(o.locataire); if (n) noms[o.id] = n; }
    send(res, 200, { cfg, libres, noms });
  } catch (e) { fail(res, e); }
}
