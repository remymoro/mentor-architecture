# Mentor : refonte d'architecture

**Mentor** met en relation des élèves et des professeurs particuliers. Un professeur publie une offre (matière, niveau, tarif horaire), un élève réserve une séance, le professeur l'accepte, l'élève la règle avec Stripe, et chacun est prévenu par email.

**Ce dépôt** est la refonte progressive de cette API NestJS, partie d'une application « classique » où les règles métier étaient mêlées à TypeORM, aux exceptions HTTP et à Stripe. Elle suit *Clean Architecture* (Robert C. Martin), l'architecture hexagonale (Alistair Cockburn) et le *Domain-Driven Design* (Eric Evans), un chapitre par commit et par tag : `git diff v0-depart v9-final` montre tout le chemin.

## La carte (modèle C4, leçon 10.4)

**Niveau 1, le contexte** : qui utilise Mentor, et avec quels systèmes il parle.

```mermaid
flowchart LR
  eleve(["Élève"]) --> mentor["Mentor<br/>API de réservation de séances"]
  prof(["Professeur"]) --> mentor
  mentor --> stripe[["Stripe<br/>paiement"]]
  stripe -- "webhook" --> mentor
  mentor --> sendgrid[["SendGrid<br/>emails"]]
```

**Niveau 2, les conteneurs** : une API NestJS (qui lance aussi la tâche planifiée d'annulation) et une base MariaDB.

```mermaid
flowchart LR
  client(["Applications clientes"]) -- "HTTPS, JSON, jeton" --> api["API NestJS 12<br/>+ tâche planifiée horaire"]
  api -- "TypeORM" --> db[("MariaDB")]
  api --> stripe[["Stripe"]]
  api --> sendgrid[["SendGrid"]]
```

**Niveau 3, les composants** : un dossier par contexte délimité (chapitre 08), reliés par des ports et un bus d'événements (chapitre 09).

```mermaid
flowchart TB
  subgraph api["API NestJS"]
    comptes["Comptes<br/>générique"]
    catalogue["Catalogue<br/>support"]
    reservation["Réservation<br/>cœur : domain, application, adapters"]
    facturation["Facturation<br/>support"]
    notifications["Notifications<br/>générique"]
    bus{"bus d'événements"}
  end
  comptes -- "port Participants" --> reservation
  catalogue -- "port Catalogue" --> reservation
  reservation -- "SeanceReservee, SeanceReglee…" --> bus
  facturation -- "PaiementConfirme" --> bus
  bus --> reservation & notifications
  facturation -- "LectureSeances" --> reservation
  facturation --> stripe[["Stripe"]]
  notifications --> sendgrid[["SendGrid"]]
```

Le détail : [carte des contextes](docs/carte-des-contextes.md), [hexagone](docs/hexagone.md), [glossaire](docs/glossaire.md).

## Où regarder

1. **Les règles métier** sont dans [`src/reservation/domain/`](src/reservation/domain) : commencez par `seance.ts` et `seance.spec.ts`, puis `creneau.ts`.
2. **Les cas d'usage** sont dans [`src/reservation/application/`](src/reservation/application) : `reserver-une-seance.ts` orchestre, sans aucune règle à lui.
3. **Les scénarios métier**, lisibles par quelqu'un qui n'est pas développeur : [`test/reservation/scenarios.spec.ts`](test/reservation/scenarios.spec.ts).
4. **Les règles d'architecture**, vérifiées à chaque push : [`.dependency-cruiser.cjs`](.dependency-cruiser.cjs).
5. **Le bilan, avec ses limites** : [`docs/bilan.md`](docs/bilan.md).

## Les décisions

16 ADR, un par décision, dans [`docs/decisions/`](docs/decisions/README.md) : l'identifiant entier, les transactions, le langage du domaine, le bus d'événements, les doubles réservations…

## Lancer le projet

```bash
npm install
cp .env.example .env && docker compose up -d   # remplis JWT_SECRET et les clés de test Stripe ; MariaDB 11.8
npm run start:dev
```

Vérifier :

```bash
npm test                    # 107 tests rapides, sans base : domaine, cas d'usage, API avec adapters en mémoire
npm run test:integration    # adapters sur base réelle (SQLite, ou MariaDB avec TEST_DB=mariadb) et parcours complets
npm run test:e2e            # les parcours complets seuls
npm run lint && npm run lint:archi && npm run build
npm run archi:graphe        # graphe des dépendances (Mermaid) ; archi:svg pour une image (Graphviz)
npm run archi:metriques     # instabilité de chaque dossier
```

Les tests et un démarrage complet sont vérifiés sur SQLite ; le démarrage sur MariaDB (`docker compose`) n'a pas pu l'être dans l'environnement de la refonte.

## Les étapes

| Tag | Chapitre | État |
|---|---|---|
| `v0-depart` | Point de départ : Mentor « classique », fin du cours NestJS | ✅ |
| (sans tag) | 01 : état des lieux, voir [`docs/etat-des-lieux.md`](docs/etat-des-lieux.md) | ✅ |
| `v1-paradigmes` | 02 : fonctions pures, transitions de statut, voir [`docs/sens-des-dependances.md`](docs/sens-des-dependances.md) | ✅ |
| `v2-solid` | 03 : SOLID, voir [`docs/dependances.md`](docs/dependances.md) | ✅ |
| `v3-composants` | 04 : cycles supprimés et bloqués en CI, métriques, voir [`docs/metriques-composants.md`](docs/metriques-composants.md) | ✅ |
| `v4-architecture-propre` | 05 : domaine, cas d'usage `ReserverUnCours`, règle de dépendance, voir [`docs/decisions/`](docs/decisions/README.md) | ✅ |
| `v5-details` | 06 : persistance propre, paiement en cas d'usage (`facturation`), annulation automatique planifiée, frontières vérifiées par dependency-cruiser | ✅ |
| `v6-hexagonale` | 07 : carte de l'hexagone ([`docs/hexagone.md`](docs/hexagone.md)), persistance séparée, API testée sans base, tests rapides et tests d'intégration séparés | ✅ |
| `v7-contextes` | 08 : [glossaire](docs/glossaire.md), [sous-domaines](docs/sous-domaines.md), [carte des contextes](docs/carte-des-contextes.md), [Event Storming](docs/event-storming.md) ; `src/` rangé par contexte ; `Seance` et `Offre` dans le domaine | ✅ |
| `v8-ddd-tactique` | 09 : `Montant`, `Creneau`, identifiants typés ; agrégat `Seance` avec événements ; bus d'événements entre contextes ; pas de double réservation ; politique de remboursement | ✅ |
| `v9-final` | 10 : scénarios de test en mémoire, ADR en fichiers ([`docs/decisions/`](docs/decisions/README.md)), [bilan](docs/bilan.md), [présentation](docs/presentation.md) | ✅ |


## Le point de départ (`v0-depart`)

Une application NestJS 12 telle qu'on l'écrit habituellement, qui fonctionnait : TypeORM et MariaDB, `@nestjs/authentication`, Stripe Checkout derrière un port, SendGrid derrière un port. Sa dette, volontaire, et ce qu'elle est devenue :

- `CoursesService` servait quatre acteurs : *découpé au chapitre 03, puis en contextes au chapitre 08* ;
- les règles métier étaient mêlées à TypeORM et aux exceptions HTTP : *dans `reservation/domain` depuis le chapitre 05* ;
- `Date.now()` dans les règles : *port `Horloge` depuis le chapitre 05* ;
- `PaymentsService` modifiait l'entité d'un autre module : *cas d'usage au chapitre 06, puis événement `PaiementConfirme` au chapitre 09* ;
- un cycle `users` ↔ `courses` tenu par `forwardRef` : *supprimé au chapitre 04, et les cycles font échouer le build* ;
- `UsersService` importé par presque tous les modules : *port `Participants` au chapitre 08*.

## Routes principales

| Méthode | Route | Qui |
|---|---|---|
| POST | `/auth/register`, `/auth/login` | public |
| GET | `/users/me` · DELETE `/users/me` | connecté |
| GET | `/subjects`, `/levels`, `/announces` | public |
| POST | `/subjects`, `/levels` | professeur, admin |
| POST | `/announces` | professeur |
| POST | `/courses` | élève |
| GET | `/courses`, `/courses/:id` | élève, professeur |
| POST | `/courses/:id/confirm` | professeur |
| POST | `/courses/:id/cancel` | élève |
| POST | `/courses/:id/checkout` | élève |
| GET | `/courses/revenue?year=&month=` | admin |
| POST | `/webhooks/stripe` | Stripe (signature vérifiée) |

Une tâche planifiée annule aussi, toutes les heures, les cours réservés depuis plus de 24 heures et toujours pas payés (chapitre 06).
