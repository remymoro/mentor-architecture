# Event Storming de Mentor (chapitre 08)

Fait seul, comme outil de réflexion (leçon 8.6) : en prenant tour à tour le point de vue du professeur, de l'élève et du comptable. Sur un vrai projet, on le referait avec des personnes du métier.

Légende : 🟧 événement du domaine, 🟦 commande, 🟨 acteur, 🟪 règle (« quand… alors… »), 🟥 point chaud (question ouverte), 🩷 système externe.

## La ligne de temps

| Acteur | Commande | Événement | Règle ou système | Contexte |
|---|---|---|---|---|
| 🟨 Professeur | 🟦 Créer un compte | 🟧 Compte créé | 🟪 Quand un compte est créé, envoyer l'email de bienvenue | Comptes |
| 🟨 Professeur | 🟦 Publier une offre | 🟧 Offre publiée | | Catalogue |
| 🟨 Élève | 🟦 Créer un compte | 🟧 Compte créé | | Comptes |
| 🟨 Élève (vue : offres par matière) | 🟦 Réserver une séance | 🟧 Séance réservée | 🟪 Quand une séance est réservée, prévenir le professeur | Réservation |
| 🟨 Professeur | 🟦 Accepter la séance | 🟧 Séance acceptée | | Réservation |
| 🟨 Élève | 🟦 Régler la séance | 🟧 Paiement reçu → 🟧 Séance réglée | 🩷 Stripe ; 🟪 Quand une séance est réglée, envoyer la confirmation à l'élève | Facturation, puis Réservation |
| 🟨 Élève | 🟦 Annuler la séance | 🟧 Séance annulée | | Réservation |
| 🟨 Système (toutes les heures) | 🟦 Annuler les séances non réglées | 🟧 Séance annulée | 🟪 Quand une séance n'est pas réglée 24 h après sa réservation, l'annuler | Réservation |
| 🟨 Système (après la séance) | | 🟧 Séance terminée | 🟪 Quand une séance est terminée, programmer le versement au professeur | Réservation, puis Facturation |
| 🟨 Comptable | 🟦 Consulter le chiffre d'affaires du mois | | | Facturation |
| 🟨 Utilisateur | 🟦 Fermer son compte | 🟧 Compte fermé | 🟪 Refuser s'il reste des séances à venir | Comptes, avec la Réservation |

## Les points chauds 🟥

Ce sont des questions **métier**, notées sans être tranchées : y répondre demande l'avis de personnes du métier.

1. Que se passe-t-il si le professeur ne répond pas à une réservation ? Au bout de combien de temps, et qui est prévenu ?
2. Un professeur peut-il refuser une séance ? L'élève est-il prévenu, et l'offre reste-t-elle disponible sur ce créneau ?
3. Jusqu'à quand l'élève peut-il annuler une séance réglée, et combien lui rembourse-t-on ? (La leçon 9.5 propose une politique : à valider.)
4. Le professeur peut-il annuler une séance acceptée ou réglée ? Avec quelles conséquences pour l'élève ?
5. Le délai de 24 h pour régler une séance est-il le bon ? Faut-il prévenir l'élève avant l'annulation automatique ?
6. Faut-il un rappel avant la séance ? Par email, par SMS ? Combien de temps avant ?
7. Que se passe-t-il si l'email de notification n'arrive pas ? La réservation doit-elle quand même être valide ? (Aujourd'hui : oui.)
8. Quand verse-t-on l'argent au professeur, et quelle commission Mentor prend-il ?
9. Deux élèves peuvent-ils réserver le même créneau chez le même professeur ? (Aujourd'hui : rien ne l'empêche ; leçon 9.2.)
10. Les durées autorisées (30, 45, 60, 90, 120 minutes) conviennent-elles à toutes les matières ?
11. Un compte fermé : que deviennent ses séances passées et ses avis futurs ?

## Les frontières qui apparaissent

- Tout ce qui parle d'**offres** : Catalogue.
- Tout ce qui parle de **séances et de leur cycle de vie** : Réservation.
- Tout ce qui parle d'**argent** (règlement, chiffre d'affaires, versements, remboursements) : Facturation.
- Tout ce qui parle d'**identité** (compte, connexion, fermeture) : Comptes.
- Les **messages** envoyés aux gens : Notifications.

C'est ce découpage qu'applique le chapitre 08 dans `src/`.
