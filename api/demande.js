// POST /api/demande : un client envoie un paiement, un problème ou une demande de visite.
import { sql, schema, send, fail, body, str, isMonth, ipHash, UNITS, MODES } from './_lib.js';

const TYPES = ['paiement', 'probleme', 'visite'];

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const b = body(req);
  const type = str(b.type, 20);
  const logement = str(b.logement, 4);
  if (!TYPES.includes(type)) return send(res, 400, { error: 'type' });
  if (logement && !UNITS.includes(logement)) return send(res, 400, { error: 'logement' });
  const mode = MODES.includes(b.mode) ? b.mode : '';
  const mois = isMonth(b.mois) ? b.mois : '';
  try {
    await schema();
    const ip = ipHash(req);
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM demandes WHERE ip = ${ip} AND cree > now() - interval '1 hour'`;
    if (n >= 20) return send(res, 429, { error: 'trop', message: 'Trop de messages. Réessayez plus tard.' });
    await sql`INSERT INTO demandes (type, logement, cat, descr, urg, mode, mois, ip)
      VALUES (${type}, ${logement}, ${str(b.cat, 60)}, ${str(b.descr, 1000)}, ${!!b.urg}, ${mode}, ${mois}, ${ip})`;
    send(res, 200, { ok: true });
  } catch (e) { fail(res, e); }
}
