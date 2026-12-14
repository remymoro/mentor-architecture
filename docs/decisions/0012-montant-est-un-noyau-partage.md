# 0012 — Montant est un noyau partagé

- Chapitre : 09
- Statut : Accepté

**Contexte.** La Réservation (prix d'une séance) et la Facturation (remboursement) ont besoin du même objet-valeur `Montant` (leçons 9.1 et 9.5). La règle `pas-d-acces-interne-entre-composants` interdit à un contexte d'importer le domaine d'un autre.

**Décision.** `Montant` vit dans `src/partage/domain/` : un **noyau partagé** (leçon 8.5), petit et modifié d'un commun accord. La règle d'architecture l'autorise explicitement. `Creneau` et les identifiants restent dans la Réservation.

**Conséquences.** Un couplage assumé, limité à un objet sans dépendance. Tout ajout dans `src/partage/` doit être une décision écrite ici.
