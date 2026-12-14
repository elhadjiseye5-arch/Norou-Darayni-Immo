# Norou Darayni Immo

Application mobile de gestion locative pour un immeuble à Dakar : 3 appartements (2 chambres + salon), 5 studios (chambre + salon) et une boutique.
Elle fonctionne seule sur Vercel : un site, un petit serveur (`/api`) et une base de données Postgres (Neon).

## Ce que fait l'application

**Clients** (sans compte)
- Payer le loyer : choisir son logement, puis Wave, Orange Money ou espèces, puis prévenir le gérant.
- Signaler un problème : logement, type de problème, urgent ou non.
- Voir les logements libres et demander une visite.

Chaque demande est enregistrée dans la base et, si le numéro du gérant est réglé, part aussi sur WhatsApp.

**Gérant** (code secret à 6 chiffres)
- Les 9 logements en tuiles : Payé / À payer / Libre.
- Quittance en 3 touches : tuile, moyen de paiement, envoi WhatsApp.
- Messages des clients, historique par année, export Excel de toutes les quittances.
- Réglages : numéros WhatsApp, Orange Money, lien Wave, adresse.

## Mise en ligne sur Vercel

1. Importer ce dépôt dans Vercel (Add New, Project).
2. Dans le projet : Storage, Create Database, **Neon** (Postgres), puis la relier au projet. Vercel ajoute `DATABASE_URL` tout seul.
3. Settings, Environment Variables : ajouter `GERANT_PIN` = le code à 6 chiffres du gérant.
4. Redéployer. Les tables sont créées automatiquement au premier usage.

Pour changer le code du gérant : modifier `GERANT_PIN` puis redéployer (les anciennes connexions sont alors fermées).

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | L'application (client et gérant) |
| `api/public.js` | Réglages publics et logements libres |
| `api/demande.js` | Enregistre les demandes des clients |
| `api/login.js` | Connexion du gérant par code |
| `api/gerant.js` | Données et actions du gérant |
| `api/_lib.js` | Base de données, sécurité, outils communs |

## Base de données

| Table | Contenu |
|---|---|
| `logements` | Locataire, téléphone, loyer, statut (occupé / libre) |
| `factures` | Toutes les quittances ; une annulation est marquée, jamais effacée |
| `demandes` | Paiements déclarés, problèmes, demandes de visite |
| `config` | Numéros, lien Wave, adresse |
| `echecs` | Essais de code ratés (blocage après 8 essais en 15 minutes) |
