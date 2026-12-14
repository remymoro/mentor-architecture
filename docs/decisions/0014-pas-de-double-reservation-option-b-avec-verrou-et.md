# 0014 — Pas de double réservation, option B, avec verrou et version

- Chapitre : 09
- Statut : Accepté

**Contexte.** Un professeur ne doit pas avoir deux séances qui se chevauchent. La leçon 9.2 propose l'option A (un agrégat Planning) ou l'option B (vérifier dans le cas d'usage et protéger en base).

**Décision.** Option B. `ReserverUneSeance` ouvre une unité de travail, verrouille le planning du professeur (`verrouillerPlanning` : `SELECT … FOR UPDATE` sur sa ligne avec MariaDB), lit les séances voisines et demande à `Creneau.chevauche` s'il y a conflit ; sinon il enregistre. En cas de conflit, la réponse est 409 `CRENEAU_INDISPONIBLE`. Une colonne `version` (`@VersionColumn`) ajoute le verrouillage optimiste : une mise à jour faite sur une version périmée est refusée (409 `CONFLIT_DE_VERSION`).

**Conséquences.**
- La règle reste dans le domaine (`Creneau.chevauche`) ; le repository ne fait que présélectionner les séances proches.
- Sur SQLite, il n'y a qu'une connexion : le verrou est inutile, et la vraie course entre deux réservations ne se teste que sur MariaDB (test noté `it.todo`).
- La colonne `version` apparaît dans le JSON des séances : c'est un champ ajouté, aucun champ n'est retiré.
