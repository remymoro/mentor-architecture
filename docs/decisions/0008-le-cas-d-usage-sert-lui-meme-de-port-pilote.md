# 0008 — Le cas d'usage sert lui-même de port pilote

- Chapitre : 07
- Statut : Accepté

**Contexte.** La leçon 7.2 laisse le choix : le contrôleur dépend de la classe `ReserverUnCours`, ou d'une interface `PourReserverUnCours` qu'elle implémente.

**Décision.** Pas d'interface côté pilote. Chaque cas d'usage n'a qu'une implémentation, et les tests de l'API (type 2) utilisent le vrai cas d'usage avec des adapters pilotés en mémoire.

**Conséquences.** Moins de fichiers. Si un jour on veut tester un adapter pilote sans le métier, on ajoutera l'interface à ce moment-là.
