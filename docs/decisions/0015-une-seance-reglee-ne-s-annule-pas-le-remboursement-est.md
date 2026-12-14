# 0015 — Une séance réglée ne s'annule pas ; le remboursement est prêt, mais pas branché

- Chapitre : 09
- Statut : Accepté

**Contexte.** La leçon 9.2 interdit d'annuler une séance réglée. La leçon 9.6 demande de rembourser une séance annulée si elle était réglée. Ce choix est métier (point chaud n° 3).

**Décision.**
- On garde la règle de la leçon 9.2 : annuler une séance réglée répond toujours 409. On ajoute la règle qu'une séance déjà commencée ne s'annule pas.
- `PolitiqueDeRemboursement` (service du domaine), `RembourserUneSeance` (cas d'usage) et `PaymentGateway.refund` (API Refunds de Stripe, vérifiée en décembre 2026) sont écrits et testés, mais aucun écouteur ne les appelle encore.
- L'annulation automatique ignore les séances déjà commencées (point chaud n° 5).

**Conséquences.** L'API ne change pas pour les clients. Le jour où le métier décide qu'une séance réglée peut être annulée, il suffira d'autoriser la transition et d'ajouter l'écouteur `SeanceAnnulee` dans la Facturation.
