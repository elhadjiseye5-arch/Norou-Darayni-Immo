// Outils partagés par les fonctions serveur (Vercel).
import { neon } from '@neondatabase/serverless';
import crypto from 'node:crypto';

export const UNITS = ['A1','A2','A3','S1','S2','S3','S4','S5','B1'];
export const MODES = ['Espèces','Wave','Orange Money','Free Money'];
const PUBLIC_CFG = ['societe','ville','adresse','telGerant','telProprio','wave','om'];

const url = process.env.DATABASE_URL || process.env.POSTGRES_URL || '';
export const sql = url ? neon(url) : null;

/* ---------- réponses ---------- */
export function send(res, code, body) {
  res.statusCode = code;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}
export function body(req) {
  if (req.body && typeof req.body === 'object') return req.body;
  try { return JSON.parse(req.body || '{}'); } catch { return {}; }
}
export const str = (v, max = 200) => String(v ?? '').trim().slice(0, max);
export const int = v => Math.max(0, Math.min(1e9, Math.round(+String(v ?? '').replace(/\D/g, '') || 0)));
export const isMonth = m => /^\d{4}-(0[1-9]|1[0-2])$/.test(m || '');
export function ipHash(req) {
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'inconnu';
  return crypto.createHash('sha256').update('ndi-ip|' + ip).digest('hex').slice(0, 24);
}

/* ---------- base de données : tables créées au premier appel ---------- */
let ready = null;
export function schema() {
  if (!sql) return Promise.reject(Object.assign(new Error('DATABASE_URL manquant'), { setup: true }));
  if (!ready) ready = (async () => {
    await sql`CREATE TABLE IF NOT EXISTS logements (
      id text PRIMARY KEY, locataire text DEFAULT '', tel text DEFAULT '', loyer integer DEFAULT 0,
      statut text DEFAULT '', note text DEFAULT '', maj timestamptz DEFAULT now())`;
    await sql`ALTER TABLE logements ADD COLUMN IF NOT EXISTS nom text DEFAULT ''`;
    await sql`CREATE TABLE IF NOT EXISTS factures (
      id serial PRIMARY KEY, num text NOT NULL, logement text NOT NULL, locataire text DEFAULT '', tel text DEFAULT '',
      montant integer NOT NULL, mois text NOT NULL, mode text NOT NULL, date date NOT NULL DEFAULT current_date,
      annulee boolean NOT NULL DEFAULT false, cree timestamptz NOT NULL DEFAULT now())`;
    await sql`CREATE UNIQUE INDEX IF NOT EXISTS factures_un_par_mois ON factures (mois, logement) WHERE NOT annulee`;
    await sql`CREATE TABLE IF NOT EXISTS demandes (
      id serial PRIMARY KEY, type text NOT NULL, logement text DEFAULT '', cat text DEFAULT '', descr text DEFAULT '',
      urg boolean DEFAULT false, mode text DEFAULT '', mois text DEFAULT '', etat text NOT NULL DEFAULT 'nouveau',
      ip text DEFAULT '', cree timestamptz NOT NULL DEFAULT now())`;
    await sql`CREATE TABLE IF NOT EXISTS config (k text PRIMARY KEY, v text NOT NULL DEFAULT '')`;
    await sql`CREATE TABLE IF NOT EXISTS echecs (ip text NOT NULL, quand timestamptz NOT NULL DEFAULT now())`;
  })().catch(e => { ready = null; throw e; });
  return ready;
}

export async function getConfig(all = false) {
  const rows = await sql`SELECT k, v FROM config`;
  const c = { societe: 'Norou Darayni Immo', ville: 'Dakar' };
  for (const r of rows) if (all || PUBLIC_CFG.includes(r.k)) c[r.k] = r.v;
  return c;
}
export const CFG_KEYS = PUBLIC_CFG;

/* ---------- connexion du gérant (code secret dans GERANT_PIN) ---------- */
const secret = () => crypto.createHash('sha256').update('ndi|' + (process.env.GERANT_PIN || '') + '|' + url).digest();
export function token(days = 60) {
  const exp = String(Date.now() + days * 864e5);
  return exp + '.' + crypto.createHmac('sha256', secret()).update(exp).digest('base64url');
}
export function isGerant(req) {
  if (!process.env.GERANT_PIN) return false;
  const t = String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const [exp, sig] = t.split('.');
  if (!exp || !sig || +exp < Date.now()) return false;
  const good = crypto.createHmac('sha256', secret()).update(exp).digest('base64url');
  return sig.length === good.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(good));
}
export function samePin(a, b) {
  const x = crypto.createHash('sha256').update(String(a)).digest();
  const y = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(x, y);
}

export function fail(res, e) {
  if (e && e.setup) return send(res, 503, { error: 'setup', message: 'Base de données non branchée.' });
  console.error(e);
  send(res, 500, { error: 'server', message: 'Erreur du serveur. Réessayez.' });
}
