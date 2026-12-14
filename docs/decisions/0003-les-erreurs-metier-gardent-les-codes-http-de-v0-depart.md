# 0003 — Les erreurs métier gardent les codes HTTP de `v0-depart`

- Chapitre : 05
- Statut : Accepté

**Contexte.** L'exemple de filtre de la leçon 5.5 traduit « réservation dans le passé » et « durée invalide » en 422. `v0-depart` répondait 400, et la leçon 5.6 demande que les tests e2e passent sans modification.

**Décision.** `ErreursMetierFilter` traduit ces deux erreurs en 400, `ANNONCE_INTROUVABLE` en 404, `RESERVATION_RESERVEE_AUX_ELEVES` en 403 et `TRANSITION_INVALIDE` en 409. Le corps de la réponse contient désormais un `code` stable en plus du message.

**Conséquences.** Les clients de l'API ne voient pas de différence de statut. Passer à 422 serait un changement d'API à annoncer, pas un refactoring.
