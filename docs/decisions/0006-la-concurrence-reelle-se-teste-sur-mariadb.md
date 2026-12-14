# 0006 — La concurrence réelle se teste sur MariaDB

- Chapitre : 06
- Statut : Accepté

**Contexte.** La leçon 6.5 demande de tester deux copies simultanées du même message. SQLite en mémoire n'a qu'une connexion, donc deux transactions simultanées y sont impossibles (« cannot start a transaction within a transaction »).

**Décision.** Sur SQLite, on teste ce qui fait la garantie : une seconde copie échoue à l'insertion et la transaction est annulée. Le test des deux copies simultanées est noté `it.todo`, à écrire contre MariaDB (`docker compose up`).

**Conséquences.** Tant que ce test n'existe pas, la garantie en concurrence repose sur la clé primaire de `processed_event`, et non sur un test.
