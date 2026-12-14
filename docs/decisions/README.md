# Décisions d'architecture (ADR)

Une décision importante par fichier (leçon 10.2) : le contexte, la décision, ses conséquences. Un ADR n'est jamais supprimé : si une décision change, un nouvel ADR la remplace, et l'ancien indique par lequel.

Les règles de `.dependency-cruiser.cjs` disent **quoi** est interdit ; ces fichiers disent **pourquoi**.

| ADR | Décision | Chapitre | Statut |
|---|---|---|---|
| [0001](0001-l-identifiant-d-un-cours-reste-un-entier-attribue-par.md) | L'identifiant d'un cours reste un entier attribué par la base | 05 | Accepté |
| [0002](0002-la-notification-du-professeur-passe-par-un-port.md) | La notification du professeur passe par un port provisoire | 05 | Remplacé par l'ADR 0013 au chapitre 09 |
| [0003](0003-les-erreurs-metier-gardent-les-codes-http-de-v0-depart.md) | Les erreurs métier gardent les codes HTTP de `v0-depart` | 05 | Accepté |
| [0004](0004-les-cas-d-usage-n-ont-pas-de-decorateur-nestjs.md) | Les cas d'usage n'ont pas de décorateur NestJS | 05 | Accepté |
| [0005](0005-les-transactions-passent-par-le-port-unitedetravail.md) | Les transactions passent par le port `UniteDeTravail`, avec nestjs-cls | 06 | Accepté |
| [0006](0006-la-concurrence-reelle-se-teste-sur-mariadb.md) | La concurrence réelle se teste sur MariaDB | 06 | Accepté |
| [0007](0007-la-compta-lit-les-cours-payes-par-son-propre-port.md) | La compta lit les cours payés par son propre port | 06 | Accepté |
| [0008](0008-le-cas-d-usage-sert-lui-meme-de-port-pilote.md) | Le cas d'usage sert lui-même de port pilote | 07 | Accepté |
| [0009](0009-la-persistance-de-la-reservation-est-un-parametre-de.md) | La persistance de la réservation est un paramètre de son module | 07 | Accepté |
| [0010](0010-le-langage-du-domaine-change-l-api-et-la-base-ne.md) | Le langage du domaine change, l'API et la base ne changent pas | 08 | Accepté |
| [0011](0011-l-agregat-seance-reste-immuable-ses-evenements.md) | L'agrégat Séance reste immuable, ses événements voyagent avec lui | 09 | Accepté |
| [0012](0012-montant-est-un-noyau-partage.md) | Montant est un noyau partagé | 09 | Accepté |
| [0013](0013-les-contextes-communiquent-par-un-bus-d-evenements-la.md) | Les contextes communiquent par un bus d'événements ; la Réservation règle elle-même sa séance | 09 | Accepté. Remplace l'ADR 0002 |
| [0014](0014-pas-de-double-reservation-option-b-avec-verrou-et.md) | Pas de double réservation, option B, avec verrou et version | 09 | Accepté |
| [0015](0015-une-seance-reglee-ne-s-annule-pas-le-remboursement-est.md) | Une séance réglée ne s'annule pas ; le remboursement est prêt, mais pas branché | 09 | Accepté |
| [0016](0016-les-tests-passent-par-les-cas-d-usage-et-des-faux-pas.md) | Les tests passent par les cas d'usage et des faux, pas par des mocks | 10 | Accepté |
