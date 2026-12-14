# 0007 — La compta lit les cours payés par son propre port

- Chapitre : 06
- Statut : Accepté

**Contexte.** `ExportComptableService` interrogeait directement la table des cours avec l'entité TypeORM de la réservation. La leçon 6.5 demande qu'aucun fichier hors de `adapters/persistance/` n'importe `CoursOrmEntity`.

**Décision.** La compta définit le port `SourceComptable` (« les cours payés entre deux dates »). L'adapter de lecture de la réservation, `ConsultationCours`, l'implémente, et `ReservationModule` assemble le service de la compta. Le `ComptaModule` disparaît.

**Conséquences.** La compta ne dépend plus de rien : c'est la réservation qui dépend d'elle, dans un seul sens. Le seul fichier hors de `adapters/persistance/` qui cite `CoursOrmEntity` est `reservation.module.ts`, le « main » du composant, pour `TypeOrmModule.forFeature`.
