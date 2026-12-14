# Mentor : refonte d'architecture

Mentor est une API de mise en relation entre élèves et professeurs particuliers : un professeur publie une annonce (matière, niveau, tarif horaire), un élève réserve un cours, le professeur le confirme, l'élève le paie avec Stripe, et chacun reçoit des emails.

Ce dépôt sert de **projet fil rouge** à un parcours d'architecture logicielle, inspiré de *Clean Architecture* (Robert C. Martin), de l'architecture hexagonale (Alistair Cockburn) et du *Domain-Driven Design* (Eric Evans). Chaque chapitre du parcours correspond à un commit et à un tag : on peut comparer deux étapes avec `git diff v0-depart v1-paradigmes`.

## Les étapes

| Tag | Chapitre | État |
|---|---|---|
| `v0-depart` | Point de départ : Mentor « classique », fin du cours NestJS | ✅ |
| (sans tag) | 01 : état des lieux, voir [`docs/etat-des-lieux.md`](docs/etat-des-lieux.md) | ✅ |
| `v1-paradigmes` | 02 : fonctions pures, transitions de statut, voir [`docs/sens-des-dependances.md`](docs/sens-des-dependances.md) | ✅ |
| `v2-solid` | 03 : SOLID, voir [`docs/dependances.md`](docs/dependances.md) | ✅ |
| `v3-composants` | 04 : cycles supprimés et bloqués en CI, métriques, voir [`docs/metriques-composants.md`](docs/metriques-composants.md) | ✅ |
| `v4-architecture-propre` | 05 : domaine, cas d'usage `ReserverUnCours`, règle de dépendance, voir [`docs/decisions.md`](docs/decisions.md) | ✅ |
| `v5-details` | 06 : persistance propre, paiement en cas d'usage (`facturation`), annulation automatique planifiée, frontières vérifiées par dependency-cruiser | ✅ |
| `v6-hexagonale` | 07 : carte de l'hexagone ([`docs/hexagone.md`](docs/hexagone.md)), persistance séparée, API testée sans base, tests rapides et tests d'intégration séparés | ✅ |
| `v7-contextes` | 08 : [glossaire](docs/glossaire.md), [sous-domaines](docs/sous-domaines.md), [carte des contextes](docs/carte-des-contextes.md), [Event Storming](docs/event-storming.md) ; `src/` rangé par contexte ; `Seance` et `Offre` dans le domaine | ✅ |
| `v8-ddd-tactique` | 09 : `Montant`, `Creneau`, identifiants typés ; agrégat `Seance` avec événements ; bus d'événements entre contextes ; pas de double réservation ; politique de remboursement | ✅ |
| `v9-final` | 10 : architecture vérifiée et mesurée | à venir |

## Le point de départ (`v0-depart`)

Une application NestJS 12 telle qu'on l'écrit habituellement, et qui fonctionne :

- **NestJS 12** en ESM, validation par **Zod** (Standard Schema), tests **Vitest** ;
- **TypeORM 1.x** avec **MariaDB** (SQLite en mémoire pour les tests) ;
- authentification par jeton avec **`@nestjs/authentication`** (hachage scrypt, garde globale, `@Public`) ;
- paiement **Stripe Checkout** derrière un port `PaymentGateway`, webhook signé, événements en double ignorés ;
- emails **SendGrid** derrière un port `Mailer`, templates Handlebars.

Elle contient aussi, volontairement, la dette que le parcours va rembourser :

- `CoursesService` sert quatre acteurs (élève, professeur, paiement, comptabilité) — *découpé au chapitre 03* ;
- les règles métier (prix, durées, statuts, « pas dans le passé ») sont mêlées aux requêtes TypeORM et aux exceptions HTTP — *réservation sortie dans `src/reservation/domain` et `application` au chapitre 05* ;
- `Date.now()` est appelé directement : les règles dépendent de l'heure réelle — *remplacé par le port `Horloge` dans la réservation au chapitre 05* ;
- `PaymentsService` modifie directement l'entité `Course` d'un autre module — *remplacé par le cas d'usage `EnregistrerUnPaiement` au chapitre 06* ;
- un cycle `users` ↔ `courses`, tenu par `forwardRef` (en ESM, ce cycle faisait même planter le démarrage sans contournement) — *supprimé au chapitre 04* ;
- `UsersService` est importé par presque tous les modules.

## L'organisation du code (depuis le chapitre 08)

Un dossier par contexte délimité :

| Dossier | Contexte | Sous-domaine |
|---|---|---|
| `src/reservation/` | Réservation des séances | cœur : `domain/`, `application/`, `adapters/` |
| `src/facturation/` | Règlement des séances et compta | support |
| `src/catalogue/` | Matières, niveaux, offres | support, NestJS classique |
| `src/comptes/` | Comptes, authentification, fermeture de compte | générique |
| `src/notifications/` | Notifications et emails, par écouteurs d'événements | générique |
| `src/partage/` | Noyau partagé : l'objet-valeur `Montant` (ADR 0012) | — |

Le domaine parle le langage du [glossaire](docs/glossaire.md) (séance, offre, acceptée, réglée) ; l'API et la base gardent leurs noms historiques (ADR 0010).

## Lancer le projet

```bash
npm install
cp .env.example .env        # puis remplis JWT_SECRET et les clés de test Stripe
docker compose up -d        # MariaDB 11.8
npm run start:dev
```

Tests (sans Docker ni service extérieur) :

```bash
npm test                    # rapide, sans base : domaine, cas d'usage, et API avec adapters en mémoire
npm run test:integration    # adapters sur base réelle (SQLite, ou MariaDB avec TEST_DB=mariadb) et parcours complets
npm run test:e2e            # parcours complet seul, sur SQLite en mémoire, Stripe et SendGrid simulés
npm run lint
npm run build
npm run archi:graphe       # graphe des dépendances entre modules (Mermaid)
npm run lint:archi         # règles d'architecture (cycles, domaine pur, cas d'usage sans adapters, contrats publics)
npm run archi:metriques    # instabilité de chaque module
```

Note : les tests e2e et un démarrage complet ont été vérifiés sur SQLite. Le démarrage avec MariaDB (`docker compose`) n'a pas pu être testé dans l'environnement où ce point de départ a été écrit : signale tout problème dans une issue.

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
