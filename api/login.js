// POST /api/login {pin} : le gérant entre son code secret.
import { sql, schema, send, fail, body, token, samePin, ipHash } from './_lib.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const pin = process.env.GERANT_PIN;
  if (!pin) return send(res, 503, { error: 'setup', message: 'Le code du gérant n’est pas encore réglé sur Vercel (GERANT_PIN).' });
  try {
    await schema();
    const ip = ipHash(req);
    const [{ n }] = await sql`SELECT count(*)::int AS n FROM echecs WHERE ip = ${ip} AND quand > now() - interval '15 minutes'`;
    if (n >= 8) return send(res, 429, { error: 'bloque', message: 'Trop d’essais. Attendez 15 minutes.' });
    if (!samePin(String(body(req).pin || ''), pin)) {
      await sql`INSERT INTO echecs (ip) VALUES (${ip})`;
      await new Promise(r => setTimeout(r, 700));
      return send(res, 401, { error: 'pin', message: 'Code incorrect.' });
    }
    await sql`DELETE FROM echecs WHERE quand < now() - interval '1 day'`;
    send(res, 200, { token: token() });
  } catch (e) { fail(res, e); }
}
