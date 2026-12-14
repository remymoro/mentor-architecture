# 0016 — Les tests passent par les cas d'usage et des faux, pas par des mocks

- Chapitre : 10
- Statut : Accepté

**Contexte.** Un test qui vérifie la structure (« tel service appelle tel repository avec tels arguments ») casse à chaque refactoring, alors que le comportement n'a pas changé (leçon 10.1). Le test de `ReserverUneSeance` vérifiait ainsi que `verrouillerPlanning` avait été appelé.

**Décision.**
- Les règles se testent sur le domaine, sans rien autour. Les scénarios se testent à travers les cas d'usage, avec des adapters en mémoire qui fonctionnent vraiment (`test/en-memoire/montage.ts`). Ces tests n'observent que le résultat public : les événements publiés et les erreurs.
- Chaque adapter en mémoire passe le même contrat que l'adapter réel (`test/contrats/`).
- Ce qui ne se voit qu'en base (le verrou, la contrainte unique, la version) se teste en intégration, sur une vraie base.
- Pas de `vi.fn()` qui vérifie des appels internes. L'assertion sur `verrouillerPlanning` a été retirée ; le comportement (pas de double réservation) est couvert par des scénarios.

**Conséquences.** On peut réorganiser l'intérieur d'un contexte sans toucher aux tests de scénario. En contrepartie, les adapters en mémoire sont du code à maintenir, et c'est leur contrat qui garantit qu'ils restent fidèles.
