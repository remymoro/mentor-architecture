# Métriques des composants

Chapitre 04 du parcours, leçon 4.5. Mesuré sur `v3-composants` (13 décembre 2026).

- **Ca** (fan-in) : nombre de modules qui dépendent de celui-ci.
- **Ce** (fan-out) : nombre de modules dont il dépend.
- **I** = Ce / (Ca + Ce) : instabilité, de 0 (stable, difficile à changer) à 1 (instable).
- **A** = abstractions (classes abstraites, interfaces) / types exportés : de 0 (concret) à 1 (abstrait).
- **D** = |A + I − 1| : distance à la séquence principale. Proche de 0 : bien placé.

Ca et Ce sont calculés par dependency-cruiser au niveau des dossiers (`npm run archi:metriques` les donne aussi par fichier). A est compté à la main.

| Module | Ca | Ce | I | A | D | Lecture |
|---|---|---|---|---|---|---|
| `users` | 6 | 1 | 0,14 | 0,00 | **0,86** | **zone de douleur** : tout le monde en dépend, rien n'y est abstrait |
| `catalogue` | 2 | 1 | 0,33 | 0,00 | 0,67 | assez stable et concret ; c'est un CRUD, acceptable |
| `mail` | 2 | 0 | 0,00 | 0,33 | 0,67 | stable, mais seul le port `Mailer` est abstrait |
| `compta` | 1 | 1 | 0,50 | 0,00 | 0,50 | |
| `auth` | 1 | 2 | 0,67 | 0,00 | 0,33 | instable et concret : normal pour un adapter HTTP |
| `fermeture-compte` | 1 | 2 | 0,67 | 0,00 | 0,33 | idem |
| `announces` | 2 | 2 | 0,50 | 0,20 | 0,30 | |
| `notifications` | 2 | 1 | 0,33 | 0,43 | 0,24 | les canaux sont derrière un port |
| `courses` | 5 | 4 | 0,44 | 0,33 | 0,23 | |
| `payments` | 1 | 2 | 0,67 | 0,33 | **0,00** | sur la séquence principale |
| `config` | 1 | 0 | 0,00 | 0,00 | 1,00 | un schéma Zod qui ne change presque jamais : l'exception « stable et concret » tolérée par le livre |

## Ce que le chapitre 04 a changé

- **Plus aucun cycle entre fichiers.** Le cycle `users` ↔ `courses` est cassé par un nouveau module, `fermeture-compte` (leçon 4.3, solution 2) : fermer un compte demande les comptes **et** les cours, c'est donc un composant de plus haut niveau qui dépend des deux. `UsersService` ne connaît plus les cours.
- **Plus de `forwardRef`**, ni du contournement ESM (`src/common/forward-ref.type.ts`) : sans cycle, l'application démarre normalement.
- **Les cycles font échouer le build** : règle `no-circular` en erreur, `npm run lint:archi`, et une CI GitHub Actions qui la lance avec le lint, les tests et le build. Vérifié en recréant volontairement le cycle : la commande échoue.

## Ce qui reste, honnêtement

**Au niveau des dossiers, `users` et `courses` dépendent encore l'un de l'autre**, sans cycle entre fichiers :

- `users` → `courses` : l'adapter `AnnuaireUtilisateursAdapter` implémente le port défini dans `courses/ports/`. Cette flèche est voulue (le détail dépend du port).
- `courses` → `users` : `course.entity.ts` a une relation TypeORM vers l'entité `User`, et `courses.module.ts` importe `UsersModule` pour obtenir l'adapter.

Ce sont les entités TypeORM partagées qui collent les deux modules : ce sera traité au chapitre 06 (le domaine ne connaît plus TypeORM) et au chapitre 08 (chaque contexte a ses propres modèles, reliés par identifiant).

**`users` reste dans la zone de douleur** (D = 0,86, contre 0,83 au départ). La leçon 4.5 propose qu'aucun module n'injecte plus `UsersService`. Je ne l'ai pas fait ici : ses deux derniers utilisateurs sont `auth` (inscription, connexion) et `fermeture-compte`, qui appartiennent au même futur contexte « Comptes » (chapitre 08). Un port entre eux serait artificiel. Ce qui rend `users` douloureux, c'est surtout l'**entité** `User`, importée par `announces`, `catalogue` et `courses` : même remède, chapitres 06 et 08.

## Réflexion sur le découpage (sans le faire)

Pour « cours en groupe », les modules touchés seraient : `courses` (réservation, statut, capacité), `announces` (l'annonce accepte les groupes), `payments` (un paiement par élève), `notifications` (messages). Quatre modules pour un seul besoin : le découpage par entité technique ne suit pas les raisons de changer (CCP). Pistes de découpage par capacité métier : **catalogue des offres**, **réservation**, **facturation**, **comptes**. Le DDD (chapitre 08) donnera la méthode pour le confirmer.
