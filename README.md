# Norou Darayni Immo

Application mobile de gestion locative pour un immeuble à Dakar : 3 appartements (2 chambres + salon), 5 studios (chambre + salon) et une boutique.

## Fonctions

**Espace gérant** (onglet « Gérant »)
- Les 9 logements en grosses tuiles colorées : Payé / À payer / Libre.
- « Il a payé » → choix du mode (Espèces, Wave, Orange Money, Free Money) → quittance numérotée, montant en lettres.
- Envoi de la quittance sur WhatsApp en un clic, rappel poli pour les loyers en retard.
- Total encaissé / attendu du mois, historique par logement.
- Suivi des problèmes (avec « Prévenir le propriétaire »), des demandes de visite, et réglages (numéros, lien Wave, adresse).

**Espace public**
- Logements disponibles avec loyer et réservation de visite.
- Paiement du loyer (lien Wave, instructions Orange Money #144#, Free Money) puis envoi de la preuve au gérant sur WhatsApp.
- Signalement d'un problème au gérant et au propriétaire.

## Technique

Une seule page `index.html` (HTML, CSS, JavaScript, sans dépendance).
Elle est publiée comme artifact Claude et utilise son stockage partagé (`claude.use("db")`) :

| Collection     | Lecture        | Écriture      |
|----------------|----------------|---------------|
| `config`, `annonces` | tout le monde | gérant |
| `logements`, `factures`, `signalements`, `visites` | gérant | gérant |

Hébergée ailleurs (GitHub Pages, Vercel…), la page s'affiche et les boutons WhatsApp fonctionnent,
mais l'espace gérant a besoin d'un back-end (par exemple Supabase ou Firebase) à brancher à la place de `claude.use("db")`.
