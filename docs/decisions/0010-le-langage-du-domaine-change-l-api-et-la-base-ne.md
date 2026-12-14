# 0010 — Le langage du domaine change, l'API et la base ne changent pas

- Chapitre : 08
- Statut : Accepté

**Contexte.** Le glossaire (`docs/glossaire.md`) adopte le langage de la leçon 8.2 : une offre, une séance, réservée, acceptée, réglée, annulée. Renommer la table `course` demanderait une migration ; renommer les routes ou les champs JSON casserait les clients de l'API.

**Décision.** Option prudente de la leçon 8.7 : le langage change dans le domaine et les cas d'usage, et les adapters traduisent.
- Statuts : `reservee`, `acceptee`, `reglee`, `annulee` dans le domaine ; `pending`, `confirmed`, `paid`, `cancelled` en base et dans le JSON. La correspondance est écrite une seule fois, `STATUT_EXTERNE`, dans `consultation-seances.port.ts`, et utilisée par le mapper de persistance.
- Routes, corps de requête et réponses restent ceux de v0-depart (`/courses`, `announceId`). Le contrôleur traduit `announceId` en `offreId`.
- Les codes d'erreur (`ANNONCE_INTROUVABLE`, `COURS_INTROUVABLE`) et les messages des services NestJS classiques restent ceux de l'API. Les messages des erreurs du domaine, eux, parlent maintenant de séance.
- `ExportComptableService` et sa route rejoignent la Facturation. `GET /courses/revenue` doit être enregistrée avant `GET /courses/:id`, sinon « revenue » est lu comme un identifiant : `FacturationModule` est importé avant `ReservationModule` dans `AppModule`, et `test/compta.e2e-spec.ts` vérifie l'ordre.

**Conséquences.**
- Les clients de l'API ne voient pas de différence, sauf le texte de quelques messages d'erreur métier.
- Deux vocabulaires coexistent, chacun à sa place : le domaine parle le langage du métier, les adapters parlent celui des contrats extérieurs. La traduction a un endroit précis.
- L'ordre des modules dans `AppModule` compte désormais ; le test de la compta le protège.
- Le chapitre 08 tient en un commit, comme les autres (règle du dépôt), et non en une suite de petits commits comme le suggère la leçon 8.7.
