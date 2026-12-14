# Bilan : l'état des lieux final (chapitre 10)

Leçon 10.3. Le même exercice que l'[état des lieux du chapitre 01](etat-des-lieux.md), refait sur le même périmètre (`src/` et `test/`), pour comparer `v0-depart` et `v9-final`. Chaque conclusion a sa preuve : un graphe, un test ou une mesure.

## 1. Le graphe

`npm run archi:graphe` (Mermaid) ou `npm run archi:svg` (image : [graphe-dependances.svg](graphe-dependances.svg)), au niveau des contextes :

```mermaid
flowchart LR
  main --> app[app.module]
  app --> comptes & catalogue & reservation & facturation & notifications & config
  facturation --> reservation
  notifications --> reservation
  catalogue --> reservation
  comptes --> reservation
  facturation --> partage
  reservation --> partage
  reservation -. "persistance et assemblage" .-> catalogue
  reservation -. "persistance et assemblage" .-> comptes
  comptes -. "email de bienvenue" .-> notifications
```

- **Zéro cycle entre fichiers**, vérifié par `no-circular` à chaque build (au départ : `users` ↔ `courses`, tenu par `forwardRef`).
- **Les flèches pleines vont vers la Réservation**, le cœur : les autres contextes implémentent ses ports (`Catalogue`, `Participants`) ou lisent son langage publié (`LectureSeances`, ses événements).
- **Les flèches en pointillés sont les couplages restants**, tous hors du domaine et des cas d'usage :
  - l'adapter de persistance de la Réservation garde des relations TypeORM vers les tables `user` et `announce` (clés étrangères), et `reservation.module.ts` importe les modules qui fournissent ses ports ;
  - l'inscription (`comptes/auth`) envoie l'email de bienvenue directement par le `MailService`, sans événement.
- `reservation/domain/` et `reservation/application/` n'importent ni NestJS, ni TypeORM, ni un autre contexte : les règles `domaine-pur`, `application-sans-adapters` et `reservation-autonome` le vérifient.

## 2. Le tableau des changements

Les mêmes scénarios qu'au chapitre 01, comptés sur le code.

| Scénario | v0-depart | Aujourd'hui | Où |
|---|---|---|---|
| Passer de MariaDB à PostgreSQL | 6 fichiers, dont l'entité qui était aussi le modèle métier | 6 fichiers, aucun dans un domaine ni un cas d'usage : `app.module.ts`, `env.schema.ts`, `seance.orm-entity.ts` (type `datetime`), `package.json`, `docker-compose.yml`, `.env.example` | configuration et persistance |
| Remplacer TypeORM | **17** fichiers, dont les 5 services métier | 18 fichiers, **dont 0 dans un domaine ou un cas d'usage** ; pour le cœur, seulement `reservation/adapters/persistance/` (6 fichiers) | adapters, modules, et les contextes CRUD volontairement simples (catalogue, comptes) |
| Remplacer Stripe | 3 | 3 : l'adapter, sa ligne dans le module, l'en-tête `stripe-signature` du webhook | un adapter |
| Ajouter une appli mobile | 0 | 0 : même API, mêmes jetons | aucun |
| Réserver depuis une tâche planifiée | 2 nouveaux, mais les règles lançaient des exceptions HTTP | 1 nouvel adapter pilote, comme `AnnulationAutomatiqueJob` : `ReserverUneSeance` ne connaît pas HTTP | un adapter pilote |
| Séances en groupe | 7 fichiers dans 3 modules | environ 8 fichiers, **tous dans `reservation/`** : la séance, ses événements, le cas d'usage, la persistance | surtout `reservation/domain/` |
| Tester « une séance ne se règle qu'une fois » sans base | **impossible** | fait, en quelques millisecondes : `seance.spec.ts` et `test/reservation/scenarios.spec.ts` | déjà fait |

Le nombre de fichiers ne baisse pas toujours : ce qui change, c'est **où** ils sont. Les changements techniques ne touchent plus les règles, et un changement métier reste dans un seul contexte.

## 3. Les métriques

Instabilité I = Ce / (Ca + Ce), mesurée par dependency-cruiser au niveau des dossiers (`npm run archi:metriques`). Abstraction A = types abstraits (classes abstraites, interfaces, types) / types exportés, comptée sur le code. D = |A + I − 1|.

| Dossier | Ca | Ce | I | A | D | Lecture |
|---|---|---|---|---|---|---|
| `reservation/application/ports` | 43 | 6 | 0,12 | 0,94 | **0,06** | stable et abstrait : les ports, sur la séquence principale |
| `reservation/domain` | 29 | 2 | 0,06 | 0,45 | 0,49 | très stable, à moitié concret (voir plus bas) |
| `reservation/application` | 35 | 17 | 0,33 | 0,74 | **0,07** | cas d'usage et ports, bien placés |
| `reservation/adapters` | 6 | 36 | 0,86 | 0,13 | **0,01** | instables et concrets : c'est leur place |
| `facturation/application` | 11 | 4 | 0,27 | 0,79 | **0,06** | |
| `partage` (Montant) | 6 | 0 | 0,00 | 0,00 | 1,00 | l'exception tolérée : un objet-valeur qui ne change presque jamais |
| `catalogue` | 3 | 8 | 0,73 | 0,10 | 0,17 | CRUD classique, assez bien placé |
| `comptes` | 11 | 7 | 0,39 | 0,19 | 0,42 | encore utilisé par beaucoup de modules (jetons, `User`) |
| `notifications` | 3 | 5 | 0,63 | 0,26 | 0,11 | les canaux sont derrière un port |

Comparé au chapitre 04 :
- `users`, qui était dans la **zone de douleur** (D = 0,86), est devenu `comptes`, à D = 0,42. Il reste trop utilisé, à cause de l'entité `User` et de la persistance de la Réservation (point 1).
- Le cœur se range comme le livre le prévoit : les ports sont stables et abstraits, les adapters instables et concrets.
- Le **domaine** est très stable mais à moitié concret (D ≈ 0,5). C'est attendu : `Seance`, `Creneau` et `Montant` sont des classes concrètes que tout le monde utilise. Elles ne changent que si le métier change, et elles sont couvertes par les tests les plus rapides. La métrique le signale, et le jugement l'accepte.

## 4. Les tests

| Mesure | v0-depart | Aujourd'hui |
|---|---|---|
| Fichiers de test | 1 (e2e) | 19 |
| Tests | 7, tous de bout en bout, sur une base | **107 rapides** (`npm test`, 3 s, sans base ni Docker), dont **99 sans NestJS** ; **20 d'intégration** (`npm run test:integration`) |
| Contrats | aucun | `Mailer`, `PaymentGateway`, `SeanceRepository` (en mémoire et TypeORM), `PaiementConfirme` (entre deux contextes) |

**Couverture des règles du glossaire et de l'Event Storming par un test du domaine ou d'un cas d'usage : 12 règles sur 12.** Les voici : seul un élève réserve ; pas dans le passé ; durées autorisées ; prix figé, même si le tarif change ; seule une séance réservée s'accepte ; seule une séance acceptée se règle ; une seule fois ; une séance réglée ne s'annule pas ; une séance commencée non plus ; pas de chevauchement chez un professeur ; annulation automatique après 24 h ; politique de remboursement.

**Les 11 points chauds** de l'Event Storming restent des questions ouvertes : ce ne sont pas des règles, donc pas des tests.

## 5. Le bilan honnête

### Ce qui s'est amélioré

- Les règles métier sont au même endroit (`reservation/domain/`), en TypeScript pur, testées en millisecondes. Au départ, elles étaient dispersées dans `CoursesService` et `PaymentsService`, mêlées à TypeORM et aux exceptions HTTP, et une règle était même dupliquée.
- Les détails sont à l'extérieur : TypeORM, Stripe, SendGrid et NestJS ne touchent ni le domaine ni les cas d'usage, et la CI le vérifie à chaque push.
- Les contextes communiquent par des ports et des événements. Ajouter une réaction (un rappel, un versement), c'est ajouter un écouteur.
- Chaque décision a son ADR (16), et chaque étape a son tag : on peut lire la refonte chapitre par chapitre.

### Ce que ça a coûté

- **Le code a grossi :** 94 fichiers et 2 740 lignes dans `src/`, contre 37 fichiers et 1 109 lignes au départ. Les tests sont passés de 109 à environ 1 600 lignes, adapters en mémoire compris.
- **Des conversions à maintenir :** le mapper de la séance, les statuts historiques (`STATUT_EXTERNE`), le contrôleur qui traduit `announceId` en offre.
- **Des pièges nouveaux, chacun protégé par un test :** l'ordre des modules pour la route de la compta, le module de persistance qu'il a fallu passer en paramètre.
- **Du temps :** dix chapitres de refonte pour une API de cette taille. Sur un vrai projet, on ne l'aurait fait que pour le cœur, et progressivement.

### Ce qui reste

- **L'outbox** (ADR 0013) : si le serveur tombe entre l'enregistrement et la publication, un événement est perdu, y compris un paiement. C'est la première chose à faire avant une vraie mise en production.
- **Les tests de concurrence sur MariaDB** : paiement en double, double réservation. Ils sont notés en `it.todo`, faute de Docker ici.
- **Les points chauds métier** : 11 questions sans réponse, dont la politique de remboursement (écrite, mais pas branchée).
- **La persistance de la Réservation** dépend encore des tables des comptes et des offres. On pourrait la remplacer par de simples colonnes d'identifiants, mais les lectures (emails, matière) font des jointures : c'est un vrai arbitrage, pas un oubli.
- **L'email de bienvenue** devrait partir d'un événement `CompteCree`, comme les autres.
- **Là où l'architecture complète n'en valait pas la peine :** le Catalogue et les Comptes sont restés des CRUD NestJS classiques, volontairement. Les découper en domaine, cas d'usage et adapters aurait multiplié les fichiers sans protéger aucune règle.
