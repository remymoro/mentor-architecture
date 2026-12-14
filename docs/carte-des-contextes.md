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
  RESERVATION -- "langage publié : LectureSeances, SourceComptable<br/>(événements au chapitre 09)" --> FACTURATION
  RESERVATION -- "NotificationsReservation (provisoire, ADR 0002)" --> NOTIFICATIONS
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
| Réservation → Facturation | **langage publié** | Ports `LectureSeances` (données simples) et `SourceComptable` (pour la compta) |
| Réservation → Notifications | provisoire | Port `NotificationsReservation`, traduit vers le `Notifier` dans `reservation.module.ts` |
| Facturation → Stripe | **couche anti-corruption** | `StripePaymentGateway` traduit Checkout, PaymentIntent… dans notre langage |
| Notifications → SendGrid | **couche anti-corruption** | `SendGridMailer` derrière `Mailer` |
| Comptes ↔ `@nestjs/authentication` | **conformiste** | On adopte son modèle (`@CurrentUser`, jetons) sans traduction : acceptable pour un sous-domaine générique |

## Ce qui ne respecte pas encore la carte

- **La Facturation modifie la séance** : `EnregistrerUnPaiement` charge la `Seance` et appelle `regler()`. Un contexte ne devrait pas toucher l'agrégat d'un autre (leçons 8.5 et 9.2). Au chapitre 09, la Facturation publiera « paiement confirmé » et la Réservation réglera la séance elle-même.
- **Le webhook prévient l'élève en appelant directement le `Notifier`**, et la réservation prévient le professeur par un port provisoire. Au chapitre 09, des écouteurs du contexte Notifications réagiront aux événements.
- **`src/reservation/index.ts` exporte encore l'entité `Seance`**, parce que la Facturation en a besoin pour le point précédent. Elle disparaîtra du contrat public au chapitre 09.

## Où mettre un contexte « Avis » ?

Les élèves noteraient les professeurs après une séance. Ce serait un nouveau contexte, en **aval** de la Réservation : il réagirait à l'événement « séance terminée » (chapitre 09) pour autoriser un avis, sans que la Réservation le connaisse. La mise en relation, en aval des Avis et du Catalogue, lirait les notes pour classer les professeurs.
