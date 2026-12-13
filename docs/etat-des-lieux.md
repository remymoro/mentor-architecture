# État des lieux de Mentor (`v0-depart`)

Chapitre 01 du parcours, leçon 1.4. Ce document photographie l'architecture **avant** toute refonte. On refera exactement le même exercice au chapitre 10 pour mesurer le progrès.

Mesuré sur le tag `v0-depart` (NestJS 12, 37 fichiers TypeScript dans `src/`).

## 1. Le graphe des dépendances entre modules

Généré avec dependency-cruiser (`npm run archi:graphe`), puis mis en forme :

```mermaid
flowchart LR
  main --> app[app.module]
  app --> users & auth & catalogue & announces & courses & payments & config
  auth --> users
  auth --> mail
  catalogue --> users
  announces --> catalogue
  announces --> users
  courses --> announces
  courses --> mail
  courses --> users
  courses --> common
  users --> courses
  users --> common
  payments --> courses
  payments --> mail
```

### Ce qu'on y voit

- **Un cycle** : `users` → `courses` → `users`, aux deux niveaux (les services et les modules NestJS). Il tient grâce à `forwardRef`, et en ESM il a même fait planter le démarrage : il a fallu le contournement de `src/common/forward-ref.type.ts`. dependency-cruiser le détecte (`npm run archi:cycles`).
- **`users` est partout** : 13 fichiers en dehors de `src/users/` en dépendent (entités, services, contrôleurs). Le moindre changement de `User` se propage partout.
- **`courses` est un carrefour** : il dépend de `announces`, `mail` et `users`, et `payments` et `users` dépendent de lui.
- **`mail` et `payments` sont déjà protégés** par un port (`Mailer`, `PaymentGateway`) : ce sont les seuls endroits où une technologie externe est isolée.

## 2. Qui dépend de quelle technologie ?

| Module | Fichiers | Dépendances externes |
|---|---|---|
| `announces` | 4 | `@nestjs/common`, `@nestjs/authentication`, `@nestjs/typeorm`, `typeorm`, `zod` |
| `auth` | 4 | `@nestjs/common`, `@nestjs/authentication`, `zod` |
| `catalogue` | 5 | `@nestjs/common`, `@nestjs/authentication`, `@nestjs/typeorm`, `typeorm`, `zod` |
| `courses` | 4 | `@nestjs/common`, `@nestjs/authentication`, `@nestjs/typeorm`, `typeorm`, `zod` |
| `mail` | 6 | `@nestjs/common`, `@nestjs/config`, `@sendgrid/mail`, `handlebars`, `fs`, `path` |
| `payments` | 6 | `@nestjs/common`, `@nestjs/authentication`, `@nestjs/config`, `@nestjs/typeorm`, `typeorm`, `stripe`, `express` |
| `users` | 4 | `@nestjs/common`, `@nestjs/authentication`, `@nestjs/typeorm`, `typeorm` |

- **TypeORM** est importé par **17 fichiers** sur 37, dont les 5 services métier.
- Les **exceptions HTTP** sont lancées depuis **5 services** (22 au total, dont 10 dans `CoursesService`) : les règles métier parlent HTTP.
- **L'heure réelle** (`Date.now()`, `new Date()`) est lue 3 fois dans `CoursesService` : les règles « pas dans le passé » et « cours à venir » ne se testent qu'en manipulant l'horloge du système.
- **Stripe** n'est importé que par l'adapter `stripe-payment-gateway.ts`, le module qui le branche, et le nom de l'en-tête `stripe-signature` dans le contrôleur.

## 3. Les changements qui feraient mal

Pour chaque scénario, les fichiers de `src/` qu'il faudrait modifier, comptés sur le code.

| Scénario | Fichiers touchés | Les plus risqués |
|---|---|---|
| Passer de MariaDB à PostgreSQL | 6 : `app.module.ts`, `env.schema.ts`, `course.entity.ts` (type `datetime`), `package.json`, `docker-compose.yml`, `.env.example` | `course.entity.ts` : c'est aussi le modèle métier |
| Remplacer TypeORM par un autre ORM | **17** : toutes les entités, tous les modules, les 5 services métier | les services : la logique métier est écrite en requêtes TypeORM (`MoreThan`, `In`, `Between`, `manager`) |
| Remplacer Stripe | 3 : l'adapter, le module, le contrôleur du webhook | faible : le port `PaymentGateway` a fait son travail |
| Ajouter une appli mobile | 0 : elle utilise la même API et les mêmes jetons | aucun |
| Réserver un cours depuis une tâche planifiée | 2 nouveaux, mais `CoursesService.reserve` lance des `ForbiddenException` et des `BadRequestException` qui n'ont pas de sens hors HTTP | les règles parlent HTTP |
| Cours en groupe (plusieurs élèves) | 7 : `course.entity.ts`, `courses.service.ts`, `courses.controller.ts`, `announce.entity.ts`, `announces.service.ts`, `announces.controller.ts`, `payments.service.ts` (+ les tests) | `courses.service.ts` : la relation « un élève » est utilisée dans 6 méthodes |
| Tester « un cours ne se paie qu'une fois » sans base | **impossible** : la règle est dans la transaction de `PaymentsService`, écrite avec le `manager` de TypeORM | toute la règle de paiement |

## 4. Où sont les règles métier ?

Inventaire pour la leçon 1.3 : les règles qui font la valeur de Mentor, et l'endroit où elles vivent aujourd'hui.

| Règle | Où |
|---|---|
| Seul un élève réserve un cours | `CoursesService.reserve`, avec un `ForbiddenException` |
| On ne réserve pas dans le passé | `CoursesService.reserve`, avec `Date.now()` et un `BadRequestException` |
| Durées autorisées : 30, 45, 60, 90, 120 min | `CoursesService.reserve`, tableau en dur |
| Le prix est figé à la réservation (tarif horaire × durée) | `CoursesService.reserve`, calcul en ligne |
| Seul un cours en attente peut être confirmé | `CoursesService.confirm` |
| Un cours payé ne s'annule pas | `CoursesService.cancel` |
| On ne paie qu'un cours confirmé | `PaymentsService.createCheckout` **et** `PaymentsService.markPaid` (règle dupliquée) |
| Un paiement n'est traité qu'une fois | `PaymentsService.markPaid`, table `processed_event` |
| Seul un professeur publie une annonce | `AnnouncesService.create` |
| On ne supprime pas un compte avec des cours à venir | `UsersService.delete`, qui appelle `CoursesService` (d'où le cycle) |

Aucune de ces règles ne se teste sans NestJS et sans base de données.

## 5. À compléter par Remy

- [ ] Tes propres estimations du tableau 3, **avant** de lire les chiffres ci-dessus : où t'es-tu trompé ?
- [ ] Un scénario de changement de ton choix, ajouté au tableau.
- [ ] Le fichier que tu hésiterais le plus à modifier, et pourquoi (question de la leçon 1.2).
