# Inventaire des dépendances du métier (DIP)

Chapitre 03 du parcours, leçon 3.5. Pour chaque dépendance du code métier : est-elle **volatile** (elle change, ou on pourrait vouloir la remplacer) ? Est-elle **inversée** (le métier dépend d'une abstraction qu'il définit, et le détail l'implémente) ?

Mesuré sur `v2-solid`.

| Dépendance | Volatile ? | Inversée ? | Où |
|---|---|---|---|
| Stripe | oui | ✅ port `PaymentGateway` | `src/payments/` |
| SendGrid | oui | ✅ port `Mailer` | `src/mail/` |
| Canaux de notification | oui | ✅ port `NotificationChannel` + `Notifier` (OCP) | `src/notifications/` |
| Données utilisateur, vues des cours | oui | ✅ port `AnnuaireUtilisateurs` (ISP) | `src/courses/ports/` |
| TypeORM (`Repository`, `MoreThan`, `In`, `Between`, `manager`) | oui | ❌ injecté dans 8 services | tous les `*.service.ts` sauf `mail` |
| Exceptions HTTP NestJS dans les services | oui (liées au web) | ❌ 19 levées dans 7 services | chapitre 05 |
| L'heure réelle (`Date.now()`, `new Date()`) | oui (rend les tests imprévisibles) | ❌ 3 appels | `reservation.service.ts`, `consultation-cours.service.ts` |
| `@nestjs/authentication` (`@CurrentUser`, `@Public`) | moyennement | non, et c'est acceptable : uniquement dans les contrôleurs | contrôleurs |
| `Date`, `Math`, `node:crypto`, `Intl` | non (bibliothèque standard) | inutile | partout |

Les lignes ❌ sont la feuille de route des chapitres 05 (cas d'usage, erreurs métier, horloge) et 06 (persistance derrière des ports).

## Ce que le chapitre 03 a changé

| Principe | Avant (`v1-paradigmes`) | Après (`v2-solid`) |
|---|---|---|
| **SRP** | `CoursesService` servait 4 acteurs (130 lignes) | `ReservationService` (élève), `PlanningProfesseurService` (professeur), `ConsultationCoursService` (lectures partagées), `ExportComptableService` (comptabilité, module `compta`). Le contrôleur sert de façade. |
| **OCP** | Réservation et paiement appelaient `MailService` directement | Ils annoncent un événement au `Notifier`, qui le diffuse à ses canaux. `LogChannel` a été ajouté sans modifier le `Notifier`. |
| **LSP** | Rien ne garantissait que les faux se comportent comme les vrais | Tests de contrat (`test/contrats/`) lancés sur `FakeMailer`, `FakePaymentGateway` **et** le vrai `StripePaymentGateway` (vérification de signature, sans réseau). |
| **ISP** | Le module des cours injectait tout `UsersService` (création, suppression…) | Il ne voit que `AnnuaireUtilisateurs.trouver()`, qui renvoie 3 champs. Il ne peut plus supprimer de compte ni lire de hash. |
| **DIP** | — | Cet inventaire. |

Effet de bord utile : le cycle `users` ↔ `courses` entre **services** a disparu (les cours n'injectent plus `UsersService`). Il reste le cycle entre **modules** NestJS, qui sera supprimé au chapitre 04.
