# 0013 — Les contextes communiquent par un bus d'événements ; la Réservation règle elle-même sa séance

- Chapitre : 09
- Statut : Accepté. Remplace l'ADR 0002

**Contexte.** Jusqu'au chapitre 08, la Facturation modifiait la séance (`EnregistrerUnPaiement` appelait `regler()`), et les emails partaient d'appels directs au `Notifier`. Les leçons 8.5, 9.2 et 9.4 demandent que chaque contexte ne modifie que ses propres agrégats, et que les autres réagissent à des événements.

**Décision.**
- Bus : `@nestjs/event-emitter` (`EventEmitterModule.forRoot()`), dans le même processus. Chaque contexte publie par son propre port `PublicateurEvenements`, avec `emitAsync`, qui attend les écouteurs.
- Réservation : ses cas d'usage publient `SeanceReservee`, `SeanceAcceptee`, `SeanceReglee` et `SeanceAnnulee` après l'enregistrement. Le port provisoire `NotificationsReservation` disparaît.
- Facturation : `EnregistrerUnPaiement` ne fait plus qu'une écriture (l'événement Stripe traité, une transaction pour un agrégat) et publie `PaiementConfirme`. Un écouteur de la Réservation appelle `ReglerUneSeance`.
- La Réservation n'importe rien de la Facturation : son écouteur décrit le message qu'il accepte (`PaiementConfirmeRecu`), et un test de contrat vérifie que la Facturation le respecte. La règle `reservation-autonome` de dependency-cruiser l'impose.
- Notifications : deux écouteurs, sur `SeanceReservee` (prévenir le professeur) et `SeanceReglee` (confirmer à l'élève). Ils lisent les emails et la matière par `LectureSeances`, le langage publié de la Réservation.
- Écouteurs idempotents : chaque fait n'arrive qu'une fois par séance, donc la clé `type:seanceId` suffit. Elle est gardée en mémoire, puisque le bus ne redistribue pas un événement.

**Conséquences.**
- Ajouter une réaction (un rappel, un versement au professeur), c'est ajouter un écouteur, sans toucher au cœur.
- Par défaut, `suppressErrors` vaut `true` : l'erreur d'un écouteur est écrite dans les logs, pas renvoyée au cas d'usage. L'écouteur du paiement écrit lui-même un avertissement si la séance ne peut pas être réglée.
- **Limite connue :** si le serveur s'arrête entre l'enregistrement et la publication, l'événement est perdu. Pour le paiement, cela voudrait dire de l'argent reçu et une séance non réglée. La prochaine étape est l'outbox (leçon 9.4) : `@nestjs/outbox` existe, et les clés d'idempotence passeraient alors en base.
