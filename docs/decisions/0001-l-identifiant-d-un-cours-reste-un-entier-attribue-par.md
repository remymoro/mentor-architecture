# 0001 — L'identifiant d'un cours reste un entier attribué par la base

- Chapitre : 05
- Statut : Accepté

**Contexte.** La leçon 5.3 propose que l'entité du domaine reçoive son identifiant à la création (un UUID), pour ne pas dépendre de la base. La table `course` utilise un entier auto-incrémenté, référencé par la table des paiements traités et par les URL de l'API (`/courses/:id`).

**Décision.** On garde l'entier. `Cours.reserver()` crée un cours sans identifiant ; c'est `CoursRepository.enregistrer()` qui renvoie le cours avec l'identifiant attribué par la base.

**Conséquences.**
- Pas de migration de données, et l'API ne change pas.
- L'entité dépend un peu de la persistance : un cours qui vient d'être réservé n'a pas encore d'identifiant (`id: undefined`), et le cas d'usage doit utiliser le cours renvoyé par le repository.
- Le port `GenerateurId` de la leçon 5.5 n'est pas nécessaire pour l'instant.
