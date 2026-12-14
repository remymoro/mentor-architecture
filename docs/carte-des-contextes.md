# La carte des contextes de Mentor (chapitre 08)

Chaque contexte délimité est un dossier de premier niveau de `src/` (leçon 8.4). À l'intérieur d'un contexte, un mot a un seul sens ; d'un contexte à l'autre, la même personne porte des noms différents (un compte, un élève, un client).

```mermaid
flowchart TB
  COMPTES["Comptes (générique)<br/>src/comptes"]
  CATALOGUE["Catalogue (support)<br/>src/catalogue"]
  RESERVATION["Réservation (cœur)<br/>src/reservation"]
  FACTURATION["Facturation (support)<br/>src/facturation"]
  NOTIFICATIONS["Notifications (générique)<br/>src/notifications"]
  STRIPE[["Stripe (externe)"]]
  SENDGRID[["SendGrid (externe)"]]

  COMPTES -- "hôte ouvert : port Participants" --> RESERVATION
  CATALOGUE -- "client / fournisseur : port Catalogue" --> RESERVATION
  RESERVATION -- "langage publié : événements Seance…, LectureSeances" --> FACTURATION
  FACTURATION -. "événement PaiementConfirme (contrat vérifié par un test)" .-> RESERVATION
  RESERVATION -- "langage publié : SeanceReservee, SeanceReglee, LectureSeances" --> NOTIFICATIONS
  FACTURATION -- "couche anti-corruption : PaymentGateway" --> STRIPE
  NOTIFICATIONS -- "couche anti-corruption : Mailer" --> SENDGRID
  COMPTES -. "fermeture de compte : LectureSeances" .-> RESERVATION
```

Les flèches vont de l'**amont** (qui influence) vers l'**aval** (qui s'adapte), sauf les pointillés, qui montrent un appel dans l'autre sens.

## Les relations

| Relation | Type (leçon 8.5) | Dans le code |
|---|---|---|
| Comptes → Réservation | **hôte ouvert** : une question simple, « qui est l'élève, qui est le professeur ? » | La Réservation définit le port `Participants` ; Comptes l'implémente (`ParticipantsReservationAdapter`) |
| Catalogue → Réservation | **client / fournisseur** : le catalogue fournit ce dont la réservation a besoin | Port `Catalogue`, implémenté par `CatalogueReservationAdapter` |
| Réservation → Facturation | **langage publié** | Événements du domaine et port `LectureSeances` (données simples) ; la compta traduit dans `SourceComptableReservation` |
| Facturation → Réservation | **langage publié**, par le bus | Événement `PaiementConfirme` ; la Réservation décrit ce qu'elle accepte (`PaiementConfirmeRecu`) sans importer la Facturation |
| Réservation → Notifications | **langage publié**, par le bus | Écouteurs `SeanceReserveeListener` et `SeanceRegleeListener` dans les Notifications |
| Facturation → Stripe | **couche anti-corruption** | `StripePaymentGateway` traduit Checkout, PaymentIntent… dans notre langage |
| Notifications → SendGrid | **couche anti-corruption** | `SendGridMailer` derrière `Mailer` |
| Comptes ↔ `@nestjs/authentication` | **conformiste** | On adopte son modèle (`@CurrentUser`, jetons) sans traduction : acceptable pour un sous-domaine générique |

## Ce que le chapitre 09 a corrigé

- La Facturation ne modifie plus la séance : elle publie `PaiementConfirme`, et la Réservation la règle elle-même (`ReglerUneSeance`).
- Les emails partent d'écouteurs du contexte Notifications ; plus aucun cas d'usage de la Réservation n'appelle le `Notifier`.
- `src/reservation/index.ts` n'exporte plus l'entité `Seance` ni son repository : seulement des événements, des ports et des données simples.
- La règle `reservation-autonome` vérifie que la Réservation n'importe ni la Facturation ni les Notifications.

Un noyau partagé assumé : l'objet-valeur `Montant`, dans `src/partage/domain/` (ADR 0012).

## Où mettre un contexte « Avis » ?

Les élèves noteraient les professeurs après une séance. Ce serait un nouveau contexte, en **aval** de la Réservation : il réagirait à l'événement « séance terminée » (chapitre 09) pour autoriser un avis, sans que la Réservation le connaisse. La mise en relation, en aval des Avis et du Catalogue, lirait les notes pour classer les professeurs.
