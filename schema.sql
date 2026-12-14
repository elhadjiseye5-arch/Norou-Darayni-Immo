-- Norou Darayni Immo : tables de la base de données (Postgres / Neon)
-- À coller dans l'éditeur SQL de Neon. Sans risque : ne touche pas aux tables déjà créées.

CREATE TABLE IF NOT EXISTS logements (
  id        text PRIMARY KEY,            -- A1, A2, A3, S1…S5, B1
  locataire text DEFAULT '',
  tel       text DEFAULT '',
  loyer     integer DEFAULT 0,           -- en FCFA
  statut    text DEFAULT '',             -- 'occupe' ou 'libre'
  note      text DEFAULT '',
  nom       text DEFAULT '',             -- nom choisi par le gérant (ex. « Appart Diop »)
  maj       timestamptz DEFAULT now()
);

ALTER TABLE logements ADD COLUMN IF NOT EXISTS nom text DEFAULT '';

CREATE TABLE IF NOT EXISTS factures (
  id        serial PRIMARY KEY,
  num       text NOT NULL,               -- ex. 202612-A1
  logement  text NOT NULL,
  locataire text DEFAULT '',
  tel       text DEFAULT '',
  montant   integer NOT NULL,            -- en FCFA
  mois      text NOT NULL,               -- ex. 2026-12
  mode      text NOT NULL,               -- Espèces, Wave, Orange Money, Free Money
  date      date NOT NULL DEFAULT current_date,
  annulee   boolean NOT NULL DEFAULT false,
  cree      timestamptz NOT NULL DEFAULT now()
);
-- une seule quittance valide par logement et par mois
CREATE UNIQUE INDEX IF NOT EXISTS factures_un_par_mois ON factures (mois, logement) WHERE NOT annulee;

CREATE TABLE IF NOT EXISTS demandes (
  id       serial PRIMARY KEY,
  type     text NOT NULL,                -- paiement, probleme, visite
  logement text DEFAULT '',
  cat      text DEFAULT '',
  descr    text DEFAULT '',
  urg      boolean DEFAULT false,
  mode     text DEFAULT '',
  mois     text DEFAULT '',
  etat     text NOT NULL DEFAULT 'nouveau',  -- nouveau ou traite
  ip       text DEFAULT '',
  cree     timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS config (
  k text PRIMARY KEY,
  v text NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS echecs (
  ip    text NOT NULL,
  quand timestamptz NOT NULL DEFAULT now()
);

-- Vérification : doit afficher config, demandes, echecs, factures, logements
SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name;
