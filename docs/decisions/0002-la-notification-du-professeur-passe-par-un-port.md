# 0002 — La notification du professeur passe par un port provisoire

- Chapitre : 05
- Statut : Remplacé par l'ADR 0013 au chapitre 09

**Contexte.** La leçon 5.5 laisse la notification de côté (« elle viendra par un événement du domaine au chapitre 09 »). Mais le professeur était prévenu par email à chaque réservation depuis `v0-depart`, et le comportement ne doit pas changer.

**Décision.** Le cas d'usage `ReserverUnCours` appelle un port `NotificationsReservation`, défini dans `application/ports/`. Le module branche le `Notifier` existant derrière ce port (`useExisting`).

**Conséquences.** Le cas d'usage reste pur, et le professeur est toujours prévenu. Au chapitre 09, le cours produira un événement `SeanceReservee` et ce port disparaîtra.
