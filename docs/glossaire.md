# Glossaire : le langage omniprésent de Mentor (chapitre 08)

Un seul langage, pour les conversations, les tests et le code (leçon 8.2). Quand un mot change ici, il change aussi dans le code.

## La langue du code

- **Le domaine et les cas d'usage sont en français** : `Seance`, `reserver()`, `ReserverUneSeance`. C'est la langue du métier et de l'équipe.
- **La technique reste en anglais** : `Controller`, `Repository`, `Module`, ainsi que les ports hérités du cours NestJS (`PaymentGateway`, `Mailer`).
- **L'API et la base gardent leurs noms historiques** (`/courses`, `announceId`, `status: "confirmed"`, table `course`). Ce sont des contrats avec l'extérieur : les adapters traduisent (ADR 0010).

## Les termes

| Terme | Définition | Dans le code (domaine) | Dans l'API et la base | À ne pas confondre avec |
|---|---|---|---|---|
| **Offre** | Proposition publiée par un professeur : une matière, un niveau, un tarif horaire | `OffrePourReservation`, `offreId` | `announce`, `announceId` | Séance |
| **Séance** | Créneau réservé par un élève sur une offre, à une date, pour une durée | `Seance` | `course` | Offre, matière |
| **Élève** | Personne qui réserve et règle des séances | `Eleve`, `eleveId` | `student`, rôle `student` | Compte |
| **Professeur** | Personne qui publie des offres et accepte les séances | `Professeur`, `professeurId` | `teacher`, rôle `teacher` | Compte |
| **Compte** | Identité de connexion : email, mot de passe, rôle. N'existe que dans le contexte Comptes | `User` (non renommé, contexte générique) | `user` | Élève, professeur |
| **Matière** | Discipline enseignée : mathématiques, anglais… | `matiere` | `subject` | Offre |
| **Niveau** | Public visé : collège, lycée… | (catalogue) | `level` | |
| **Tarif horaire** | Prix d'une heure, en centimes, fixé dans l'offre ; il peut changer | `tarifHoraireEnCentimes` | `announce.priceInCents` | Prix de la séance |
| **Prix de la séance** | Montant convenu, calculé et figé à la réservation ; il ne suit pas le tarif | `prixEnCentimes` | `course.priceInCents` | Tarif horaire |
| **Réserver** | L'élève demande une séance sur une offre publiée | `Seance.reserver()`, statut `reservee` | `POST /courses`, `pending` | |
| **Accepter** | Le professeur donne son accord pour la séance | `accepter()`, statut `acceptee` | `POST /courses/:id/confirm`, `confirmed` | « confirmer » (ambigu : par qui ?) |
| **Régler** | L'élève paie la séance acceptée | `regler()`, statut `reglee` | `paid` | Versement au professeur, remboursement |
| **Annuler** | L'élève renonce à une séance pas encore réglée | `annuler()`, statut `annulee` | `POST /courses/:id/cancel`, `cancelled` | Rembourser |
| **Règlement** | Le paiement d'une séance par l'élève, reçu par Stripe | `EnregistrerUnPaiement` | webhook Stripe | Versement, remboursement |
| **Versement** | Ce que Mentor reverse au professeur (pas encore modélisé) | — | — | Règlement |
| **Remboursement** | Ce que Mentor rend à l'élève après annulation (chapitre 09) | — | — | Annulation |
| **Chiffre d'affaires du mois** | Somme des prix des séances réglées sur un mois | `ExportComptableService` | `GET /courses/revenue` | |

## Les mots du code qui ne suivaient pas le glossaire (exercice 2 de la leçon 8.2)

- `Cours` désignait une séance : renommé `Seance` dans le domaine.
- `confirmed` ne disait pas qui confirmait : le domaine dit `acceptee`.
- `AnnuaireUtilisateurs` et `InfosUtilisateur` faisaient entrer les comptes dans la réservation : remplacés par le port `Participants`, qui renvoie un `Eleve` ou un `Professeur`.
- `annonce` (et `announce`, qui est un verbe en anglais) : le domaine dit `offre`.
