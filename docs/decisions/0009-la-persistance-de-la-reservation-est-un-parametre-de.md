# 0009 — La persistance de la réservation est un paramètre de son module

- Chapitre : 07
- Statut : Accepté

**Contexte.** La leçon 7.5 demande de pouvoir tester l'API sans base. `ReservationModule` importait `TypeOrmModule.forFeature`, qui exige une connexion. Remplacer le module de persistance dans un test (`overrideModule`) échoue, parce que `ReservationModule` le réexporte : Nest refuse d'exporter un module qui n'est plus importé.

**Décision.**
- Les adapters TypeORM de la réservation sont dans `ReservationPersistanceModule`.
- `ReservationModule.avec(persistance)` est un module dynamique ; sans argument, il branche la persistance TypeORM. Les appels sont mémorisés : un même argument renvoie le même objet, donc une seule instance du module, même s'il est importé par plusieurs modules (application, facturation, fermeture de compte).
- Le test de l'API passe `ReservationPersistanceEnMemoireModule.avec(...)` et remplace les autres modules pilotés (`AnnouncesModule`, `UsersModule`, `NotificationsModule`) avec `overrideModule`.

**Conséquences.**
- `npm test` couvre le métier et l'API sans base ni Docker ; `npm run test:integration` couvre les adapters sur base réelle et les parcours de bout en bout. La CI lance les deux.
- Le test de l'API vérifie 400 et non 422 pour une date passée ou une durée invalide, comme l'ADR 0003.
- Les tests e2e gardent quelques vérifications d'erreurs (400, 403) qui doublonnent le test de l'API. On les garde comme filet de sécurité pendant la refonte ; ils pourront être allégés au chapitre 10.
