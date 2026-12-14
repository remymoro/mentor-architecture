# L'hexagone de Mentor (chapitre 07)

Carte des ports et des adapters (leçons 7.2 et 7.5). À gauche, les acteurs **pilotes** : ils demandent quelque chose à Mentor. À droite, les acteurs **pilotés** : Mentor leur demande quelque chose. Toutes les flèches de dépendance du code pointent vers l'intérieur.

```mermaid
flowchart LR
  subgraph Pilotes["Côté pilote (l'extérieur demande)"]
    API["API HTTP<br/>ReservationController"]
    WH["Webhook Stripe<br/>StripeWebhookController"]
    CRON["Tâche planifiée<br/>AnnulationAutomatiqueJob"]
    TESTS["Tests<br/>appel direct, supertest"]
  end

  subgraph Mentor["Intérieur : domain/ + application/"]
    RUC["ReserverUnCours"]
    CUC["ConfirmerUnCours"]
    AUC["AnnulerUnCours"]
    ACNP["AnnulerCoursNonPayes"]
    EUP["EnregistrerUnPaiement"]
  end

  subgraph Pilotes2["Côté piloté (Mentor demande)"]
    CR["CoursRepository"]
    CONS["ConsultationCours<br/>LectureCours<br/>SourceComptable"]
    CAT["Catalogue"]
    ANN["AnnuaireUtilisateurs"]
    HOR["Horloge"]
    NOT["NotificationsReservation"]
    UDT["UniteDeTravail"]
    EVT["EvenementsTraites"]
  end

  API --> RUC & CUC & AUC
  API -.lecture.-> CONS
  WH --> EUP
  CRON --> ACNP
  TESTS --> RUC & CUC & AUC & ACNP & EUP

  RUC --> CR & CAT & ANN & HOR & NOT
  CUC & AUC --> CR
  ACNP --> CR & HOR
  EUP --> UDT & EVT & CR
```

## Les ports et leurs adapters

### Côté pilote

Le port pilote est **la classe du cas d'usage elle-même** : il n'y a pas d'interface `PourReserverUnCours` (ADR 0008).

| Port (intention) | Adapters de production | Adapters de test |
|---|---|---|
| `ReserverUnCours` : pour réserver un cours | `ReservationController` (POST /courses) | appel direct (`test/reservation/reserver-un-cours.spec.ts`), supertest (`test/reservation/api-reservation.spec.ts`) |
| `ConfirmerUnCours`, `AnnulerUnCours` | `ReservationController` | appel direct, supertest |
| `AnnulerCoursNonPayes` : pour annuler les cours impayés | `AnnulationAutomatiqueJob` (@Cron, toutes les heures) | appel direct avec une horloge fixe |
| `EnregistrerUnPaiement` : pour enregistrer un paiement | `StripeWebhookController` | appel direct, en mémoire et sur vraie base (`test/integration/`) |

Stripe a deux rôles : pilote quand il nous prévient (webhook), piloté quand on lui demande une session de paiement (`PaymentGateway`).

### Côté piloté

| Port (intention) | Adapter de production | Adapters de test |
|---|---|---|
| `CoursRepository` : pour conserver les cours | `TypeOrmCoursRepository` | `CoursRepositoryEnMemoire` ; les deux passent le même contrat |
| `ConsultationCours` : pour afficher des cours | `TypeOrmConsultationCours` | `ConsultationCoursEnMemoire` |
| `LectureCours` : pour que les autres composants lisent un cours | `TypeOrmConsultationCours` | `ConsultationCoursEnMemoire` |
| `SourceComptable` : pour trouver les cours payés (compta) | `TypeOrmConsultationCours` | `ConsultationCoursEnMemoire` |
| `Catalogue` : pour connaître une annonce | `CatalogueReservationAdapter` (announces) | `CatalogueEnMemoire` |
| `AnnuaireUtilisateurs` : pour savoir qui est qui | `AnnuaireUtilisateursAdapter` (users) | `AnnuaireEnMemoire` |
| `Horloge` : pour connaître l'heure | `new Date()` | `HorlogeFixe` |
| `NotificationsReservation` : pour prévenir le professeur | `Notifier` (provisoire, ADR 0002) | `NotificationsEnMemoire`, `NotifierEnMemoire` |
| `UniteDeTravail` : pour écrire tout ou rien | `ClsUniteDeTravail` | `UniteDeTravailSansTransaction` |
| `EvenementsTraites` : pour ne traiter un paiement qu'une fois | `TypeOrmEvenementsTraites` | `EvenementsTraitesEnMemoire` |
| `PaymentGateway` : pour encaisser un paiement | `StripePaymentGateway` | `FakePaymentGateway` ; les deux passent le même contrat |
| `Mailer` : pour envoyer un email | `SendGridMailer` | `FakeMailer` ; les deux passent le même contrat |
| `NotificationChannel` : pour prévenir par un canal | `EmailChannel`, `LogChannel` | canaux de test dans `notifier.spec.ts` |

## Revue du nommage (leçon 7.5, étape 2)

Chaque port est nommé par son **besoin** et pas par une technologie : aucun ne s'appelle `StripeService` ou `TypeOrmCours`. Les types de leurs méthodes ne contiennent ni TypeORM, ni Stripe, ni Express.

Trois remarques, sans renommage :
- `PaymentGateway`, `Mailer` et `NotificationChannel` sont en anglais, les autres ports en français. Ils viennent du cours NestJS ; la langue du code sera tranchée par le glossaire du chapitre 08.
- `PaymentGateway.parseWebhook(rawBody: Buffer, signature)` parle de « webhook » et de signature. C'est acceptable : seul l'adapter du webhook l'appelle, jamais un cas d'usage.
- `VueCours`, le modèle de vue de `ConsultationCours`, garde volontairement les noms du JSON de l'API (`startsAt`, `priceInCents`) : c'est le contrat des clients, pas le langage du domaine.

## Les fuites repérées (leçon 7.5, étape 1)

| Fuite | Statut |
|---|---|
| `ReservationController` lisait les cours avec l'adapter TypeORM, sans port | **corrigée** : il passe par le port `ConsultationCours` |
| `ReservationModule` importait TypeORM directement : impossible de tester l'API sans base | **corrigée** : `ReservationPersistanceModule`, et `ReservationModule.avec(persistance)` |
| `StripeWebhookController` appelle directement le `Notifier` d'un autre composant | provisoire : événements du domaine au chapitre 09 |
| `ReservationController` appelle `ExportComptableService` (la compta) pour `GET /courses/revenue` | à traiter au chapitre 08, quand la compta rejoindra la facturation |
| `PaiementEnLigneService` (ouvrir une session Stripe) n'est pas un cas d'usage | accepté : il ne contient pas de règle métier (leçon 6.3) |

## Les quatre types de tests (leçon 7.3)

| Type | Pilote | Piloté | Fichiers | Tests | Commande |
|---|---|---|---|---|---|
| 1 | appel direct | en mémoire | `src/**/*.spec.ts`, `test/reservation`, `test/facturation`, `test/contrats` | 54 | `npm test` |
| 2 | HTTP (supertest) | en mémoire | `test/reservation/api-reservation.spec.ts` | 6 | `npm test` |
| 3 | appel direct | vraie base | `test/integration/*.spec.ts` | 9 | `npm run test:integration` |
| 4 | HTTP | vraie base | `test/mentor.e2e-spec.ts` | 7 | `npm run test:integration` |

La pyramide est respectée : beaucoup de tests du métier seul, quelques tests par adapter, peu de tests de bout en bout. Les tests de type 3 tournent sur SQLite par défaut, et sur MariaDB avec `TEST_DB=mariadb` après `docker compose up -d`.
