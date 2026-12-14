# 0005 — Les transactions passent par le port `UniteDeTravail`, avec nestjs-cls

- Chapitre : 06
- Statut : Accepté

**Contexte.** Un paiement confirmé écrit deux choses : l'événement Stripe traité et le cours payé. C'est tout ou rien. Avant, `PaymentsService` ouvrait lui-même une transaction TypeORM (`dataSource.transaction`) et manipulait l'entité TypeORM du cours, qui appartient à un autre composant.

**Décision.**
- Le cas d'usage `EnregistrerUnPaiement` demande l'atomicité au port `UniteDeTravail` (leçon 6.1). Il ne sait pas ce qu'est une transaction SQL.
- L'adapter `ClsUniteDeTravail` utilise `nestjs-cls` et `@nestjs-cls/transactional` : la transaction est rangée dans le contexte asynchrone. `TypeOrmCoursRepository` et `TypeOrmEvenementsTraites` écrivent par `TransactionHost`, donc dans la transaction en cours s'il y en a une.
- Le doublon d'un événement n'est pas vérifié par une lecture préalable : on insère, et la clé primaire de `processed_event` refuse la seconde copie. L'adapter traduit cette erreur en `EvenementDejaTraiteError`, la transaction perdante est annulée, et le cas d'usage répond « déjà traité ».

**Conséquences.**
- `test/facturation/transaction-paiement.spec.ts` prouve l'annulation sur une vraie base : on force la seconde écriture à échouer, puis on relit les deux tables.
- Les repositories de la réservation dépendent de `TransactionHost`, une bibliothèque de plus dans les adapters. Le domaine et les cas d'usage n'en savent rien.
- Pas d'appel réseau dans la transaction : l'email « paiement confirmé » part après, depuis l'adapter du webhook (provisoire, chapitre 09).
