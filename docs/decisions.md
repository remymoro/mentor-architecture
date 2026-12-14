# Décisions d'architecture (ADR)

Chaque décision importante est notée ici : le contexte, la décision, ses conséquences. Une décision n'est jamais effacée : si elle change, une nouvelle entrée la remplace. Au chapitre 10, chacune deviendra un fichier dans `docs/decisions/`.

## 0001 : l'identifiant d'un cours reste un entier attribué par la base

*Chapitre 05, statut : accepté.*

**Contexte.** La leçon 5.3 propose que l'entité du domaine reçoive son identifiant à la création (un UUID), pour ne pas dépendre de la base. La table `course` utilise un entier auto-incrémenté, référencé par la table des paiements traités et par les URL de l'API (`/courses/:id`).

**Décision.** On garde l'entier. `Cours.reserver()` crée un cours sans identifiant ; c'est `CoursRepository.enregistrer()` qui renvoie le cours avec l'identifiant attribué par la base.

**Conséquences.**
- Pas de migration de données, et l'API ne change pas.
- L'entité dépend un peu de la persistance : un cours qui vient d'être réservé n'a pas encore d'identifiant (`id: undefined`), et le cas d'usage doit utiliser le cours renvoyé par le repository.
- Le port `GenerateurId` de la leçon 5.5 n'est pas nécessaire pour l'instant.

## 0002 : la notification du professeur passe par un port provisoire

*Chapitre 05, statut : accepté, à remplacer au chapitre 09.*

**Contexte.** La leçon 5.5 laisse la notification de côté (« elle viendra par un événement du domaine au chapitre 09 »). Mais le professeur était prévenu par email à chaque réservation depuis `v0-depart`, et le comportement ne doit pas changer.

**Décision.** Le cas d'usage `ReserverUnCours` appelle un port `NotificationsReservation`, défini dans `application/ports/`. Le module branche le `Notifier` existant derrière ce port (`useExisting`).

**Conséquences.** Le cas d'usage reste pur, et le professeur est toujours prévenu. Au chapitre 09, le cours produira un événement `SeanceReservee` et ce port disparaîtra.

## 0003 : les erreurs métier gardent les codes HTTP de `v0-depart`

*Chapitre 05, statut : accepté.*

**Contexte.** L'exemple de filtre de la leçon 5.5 traduit « réservation dans le passé » et « durée invalide » en 422. `v0-depart` répondait 400, et la leçon 5.6 demande que les tests e2e passent sans modification.

**Décision.** `ErreursMetierFilter` traduit ces deux erreurs en 400, `ANNONCE_INTROUVABLE` en 404, `RESERVATION_RESERVEE_AUX_ELEVES` en 403 et `TRANSITION_INVALIDE` en 409. Le corps de la réponse contient désormais un `code` stable en plus du message.

**Conséquences.** Les clients de l'API ne voient pas de différence de statut. Passer à 422 serait un changement d'API à annoncer, pas un refactoring.

## 0004 : les cas d'usage n'ont pas de décorateur NestJS

*Chapitre 05, statut : accepté.*

**Contexte.** La leçon 6.3 discute le compromis : `@Injectable()` sur les cas d'usage, ou un assemblage par `useFactory`.

**Décision.** Pas de décorateur : `ReserverUnCours` est enregistré avec `useFactory` dans `reservation.module.ts`.

**Conséquences.** `src/reservation/application/` n'importe rien de NestJS, ce que vérifie `grep -rn "@nestjs\|typeorm" src/reservation/domain src/reservation/application`. En contrepartie, chaque cas d'usage demande une factory dans le module.
