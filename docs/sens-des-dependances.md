# Sens de l'exécution et sens des dépendances

Chapitre 02 du parcours, leçon 2.3 (et exercice de la leçon 2.5). Pour trois besoins de Mentor, on compare **qui appelle qui** à l'exécution, et **qui importe qui** dans le code. Quand les deux flèches vont en sens contraire, la dépendance est inversée : le métier ne dépend plus du détail.

## Paiements : inversé ✅

```mermaid
flowchart LR
  subgraph exec["Exécution : qui appelle qui"]
    direction LR
    PS1[PaymentsService] --> PG1[PaymentGateway] --> SPG1[StripePaymentGateway] --> S1[(SDK Stripe)]
  end
  subgraph code["Code : qui importe qui"]
    direction LR
    PS2[PaymentsService] --> PG2[PaymentGateway]
    SPG2[StripePaymentGateway] -. implémente .-> PG2
    SPG2 --> S2[(SDK Stripe)]
  end
```

`PaymentsService` n'importe que le port. C'est l'adapter qui dépend du port : la flèche du code va **contre** le sens de l'exécution.

## Emails : inversé ✅

```mermaid
flowchart LR
  subgraph exec["Exécution"]
    direction LR
    MS1[MailService] --> M1[Mailer] --> SG1[SendGridMailer] --> X1[(SDK SendGrid)]
  end
  subgraph code["Code"]
    direction LR
    MS2[MailService] --> M2[Mailer]
    SG2[SendGridMailer] -. implémente .-> M2
    FM2[FakeMailer] -. implémente .-> M2
    SG2 --> X2[(SDK SendGrid)]
  end
```

Bonus de l'inversion : `FakeMailer` se branche à la place de SendGrid dans les tests.

## Base de données : pas inversé ❌

```mermaid
flowchart LR
  subgraph exec["Exécution"]
    direction LR
    CS1[CoursesService] --> R1["Repository&lt;Course&gt; (TypeORM)"] --> DB1[(MariaDB)]
  end
  subgraph code["Code"]
    direction LR
    CS2[CoursesService] --> R2["Repository&lt;Course&gt; (TypeORM)"]
    CS2 --> E2["Course (entité TypeORM)"]
  end
```

Les deux flèches vont dans le même sens : `CoursesService` importe directement TypeORM (`Repository`, `MoreThan`, `In`, `Between`) et manipule l'entité TypeORM. Ce sera le chantier des chapitres 05 et 06.

## Ce que le chapitre 02 a changé

Les règles suivantes ne dépendent plus de rien (dossier `src/courses/domain/`, aucun import extérieur) :

| Règle | Avant | Maintenant |
|---|---|---|
| Prix = tarif horaire × durée, arrondi au centime | calcul en ligne dans `CoursesService.reserve` | `calculerPrix()`, 7 tests |
| Seul un cours en attente se confirme | `if` dans `CoursesService.confirm` | `confirmer()` |
| On ne paie qu'un cours confirmé, et une seule fois | `if` dupliqués dans `PaymentsService` | `payer()` et `estPayable()` |
| Un cours payé ne s'annule pas | `if` dans `CoursesService.cancel` | `annuler()` |

Ces fonctions lèvent des erreurs **métier** (`DureeInvalideError`, `TransitionInvalideError`) ; c'est le contrôleur qui les traduit en 400 ou 409 (`src/courses/erreurs-metier.http.ts`).

Ce qui reste volontairement en l'état, pour les chapitres suivants : les durées autorisées et la règle « pas dans le passé » (avec `Date.now()`) sont encore dans `CoursesService` ; la conversion entité ↔ domaine (`cours.mapper.ts`) est manuelle.
