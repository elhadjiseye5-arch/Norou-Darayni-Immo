// GET  /api/gerant : toutes les données du gérant.
// POST /api/gerant {action, ...} : enregistrer un changement.
import { sql, schema, send, fail, body, str, int, isMonth, isGerant, getConfig, CFG_KEYS, UNITS, MODES } from './_lib.js';

const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Dakar' });

export default async function handler(req, res) {
  if (!isGerant(req)) return send(res, 401, { error: 'auth', message: 'Reconnectez-vous.' });
  try {
    await schema();
    if (req.method === 'GET') {
      const [logements, factures, demandes, cfg] = await Promise.all([
        sql`SELECT id, nom, locataire, tel, loyer, statut, note FROM logements`,
        sql`SELECT id, num, logement, locataire, tel, montant, mois, mode, to_char(date, 'YYYY-MM-DD') AS date FROM factures WHERE NOT annulee ORDER BY mois DESC, logement`,
        sql`SELECT id, type, logement, cat, descr, urg, mode, mois, etat, cree FROM demandes ORDER BY (etat = 'traite'), cree DESC LIMIT 300`,
        getConfig(true)
      ]);
      return send(res, 200, { logements, factures, demandes, cfg });
    }
    if (req.method !== 'POST') return send(res, 405, { error: 'method' });
    const b = body(req);
    const id = str(b.id, 4);
    switch (b.action) {
      case 'locataire': {
        if (!UNITS.includes(id)) return send(res, 400, { error: 'logement' });
        const loyer = int(b.loyer);
        if (!str(b.locataire) || !loyer) return send(res, 400, { error: 'champs', message: 'Nom et loyer obligatoires.' });
        await sql`INSERT INTO logements (id, locataire, tel, loyer, statut, note, maj) VALUES (${id}, ${str(b.locataire, 80)}, ${str(b.tel, 30)}, ${loyer}, 'occupe', '', now())
          ON CONFLICT (id) DO UPDATE SET locataire = EXCLUDED.locataire, tel = EXCLUDED.tel, loyer = EXCLUDED.loyer, statut = 'occupe', maj = now()`;
        return send(res, 200, { ok: true });
      }
      case 'libre': {
        if (!UNITS.includes(id)) return send(res, 400, { error: 'logement' });
        const loyer = int(b.loyer);
        if (!loyer) return send(res, 400, { error: 'champs', message: 'Indiquez le loyer.' });
        await sql`INSERT INTO logements (id, locataire, tel, loyer, statut, note, maj) VALUES (${id}, '', '', ${loyer}, 'libre', ${str(b.note, 300)}, now())
          ON CONFLICT (id) DO UPDATE SET locataire = '', tel = '', loyer = EXCLUDED.loyer, statut = 'libre', note = EXCLUDED.note, maj = now()`;
        return send(res, 200, { ok: true });
      }
      case 'payer': {
        if (!UNITS.includes(id) || !isMonth(b.mois) || !MODES.includes(b.mode)) return send(res, 400, { error: 'champs' });
        const [l] = await sql`SELECT locataire, tel, loyer FROM logements WHERE id = ${id}`;
        const montant = int(b.montant) || (l && l.loyer) || 0;
        if (!montant) return send(res, 400, { error: 'montant', message: 'Indiquez le montant.' });
        const num = b.mois.replace('-', '') + '-' + id;
        try {
          const [f] = await sql`INSERT INTO factures (num, logement, locataire, tel, montant, mois, mode, date)
            VALUES (${num}, ${id}, ${l ? l.locataire : ''}, ${l ? l.tel : ''}, ${montant}, ${b.mois}, ${b.mode}, ${today()})
            RETURNING id, num, logement, locataire, tel, montant, mois, mode, to_char(date, 'YYYY-MM-DD') AS date`;
          return send(res, 200, { ok: true, facture: f });
        } catch (e) {
          if (e && e.code === '23505') return send(res, 409, { error: 'deja', message: 'Ce mois est déjà payé.' });
          throw e;
        }
      }
      case 'noms': {
        const noms = b.noms || {};
        for (const u of UNITS) if (u in noms)
          await sql`INSERT INTO logements (id, nom) VALUES (${u}, ${str(noms[u], 40)}) ON CONFLICT (id) DO UPDATE SET nom = EXCLUDED.nom, maj = now()`;
        return send(res, 200, { ok: true });
      }
      case 'annuler': {
        await sql`UPDATE factures SET annulee = true WHERE id = ${int(b.facture)}`;
        return send(res, 200, { ok: true });
      }
      case 'demande': {
        const etat = b.etat === 'traite' ? 'traite' : 'nouveau';
        await sql`UPDATE demandes SET etat = ${etat} WHERE id = ${int(b.demande)}`;
        return send(res, 200, { ok: true });
      }
      case 'config': {
        for (const k of CFG_KEYS) if (k in (b.cfg || {}))
          await sql`INSERT INTO config (k, v) VALUES (${k}, ${str(b.cfg[k], 300)}) ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v`;
        return send(res, 200, { ok: true, cfg: await getConfig(true) });
      }
      default: return send(res, 400, { error: 'action' });
    }
  } catch (e) { fail(res, e); }
}
