# 0011 — L'agrégat Séance reste immuable, ses événements voyagent avec lui

- Chapitre : 09
- Statut : Accepté

**Contexte.** La leçon 9.2 écrit un agrégat qui modifie son propre statut, et la leçon 9.4 une méthode `tirerEvenements()` qui vide la liste. Notre `Seance` renvoie une nouvelle copie à chaque transition depuis le chapitre 02. La leçon accepte les deux approches.

**Décision.** On garde l'immuable. Chaque transition (`accepter`, `regler`, `annuler`) renvoie une nouvelle séance qui porte les événements produits depuis son chargement (`seance.evenements`). Une séance qui vient d'être réservée n'a pas encore d'identifiant (ADR 0001) : ses événements sont gardés « en attente d'identifiant » et deviennent publiables quand le repository renvoie la séance avec `enregistreeSous(id, version)`.

**Conséquences.** Les cas d'usage publient `seanceEnregistree.evenements` après l'enregistrement. Pas de liste à vider : la copie est jetée après la publication. Le statut reste privé, et les règles ne peuvent pas être contournées.
