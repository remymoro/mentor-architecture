# Présenter Mentor (leçon 10.4)

Notes pour un portfolio ou un entretien. Adapte les verbes à ce que tu as réellement fait : la refonte a été menée pas à pas, avec un assistant ; dis-le simplement, et parle de ce que tu as compris et décidé (les choix métier du chapitre 08, les arbitrages du chapitre 09).

## Le discours de deux minutes

1. **Le point de départ.** « J'avais une API NestJS qui fonctionnait, mais où les règles métier étaient mélangées à TypeORM, aux exceptions HTTP et à Stripe. Une règle de paiement était même dupliquée, et on ne pouvait pas la tester sans base. »
2. **La démarche.** « Je l'ai refondue en dix étapes, une par tag, en suivant *Clean Architecture* puis le DDD : un domaine en TypeScript pur, des cas d'usage, des ports et des adapters, puis un découpage en contextes (réservation, facturation, catalogue, comptes, notifications). »
3. **Un exemple concret.** « La règle « une séance ne se règle qu'une fois » est dans l'agrégat `Seance`, testée en quelques millisecondes sans base. Quand Stripe confirme un paiement, la facturation publie un événement, et c'est la réservation qui règle sa séance : la réservation ne connaît ni la facturation ni les notifications. »
4. **Les chiffres.** « 107 tests rapides en 3 secondes, sans base ni Docker ; 5 règles d'architecture vérifiées par la CI à chaque push ; remplacer TypeORM ne toucherait aucun fichier du domaine ni des cas d'usage. »
5. **Le recul.** « Je ne l'ai pas appliqué partout : le catalogue et les comptes restent des CRUD NestJS classiques. Et j'ai écrit ce qui manque : l'outbox, pour ne jamais perdre un événement de paiement. »

## Une décision racontée : le prix convenu

- **Le risque :** le professeur augmente son tarif, et une réservation déjà faite change de prix.
- **Le choix :** le prix est calculé et figé dans la séance à la réservation (`Seance.reserver`) ; le tarif reste dans l'offre.
- **La preuve :** `test/reservation/scenarios.spec.ts` réserve à 30 €/h, passe le tarif à 35 €, règle, et vérifie que l'événement `SeanceReglee` porte 4 500 centimes pour 90 minutes.
- **Le coût :** le prix est stocké deux fois (offre et séance), et il faut le conserver pendant les migrations.

## Questions fréquentes

| Question | Réponse courte | Où le montrer |
|---|---|---|
| Hexagonale ou Clean Architecture ? | Même idée : le métier au centre, les dépendances vers lui. L'hexagonale raisonne en intérieur et extérieur, avec des ports pilotes et pilotés ; la Clean ajoute des cercles (entités, cas d'usage) et la règle de dépendance. J'ai combiné les deux. | [hexagone.md](hexagone.md), leçon 7.4 |
| Qu'est-ce qu'un agrégat ? | Un groupe d'objets cohérent, manipulé seulement par sa racine, qui garantit ses règles après chaque opération. Petit, référencé par identifiant, une transaction par agrégat. | `src/reservation/domain/seance.ts` |
| Entité TypeORM et entité du domaine, pourquoi deux classes ? | Pour que le métier ne dépende pas de l'ORM, et que ses propriétés restent protégées. Le prix : un mapper à maintenir. | `seance.orm-entity.ts`, `seance.mapper.ts`, ADR 0010 |
| La cohérence entre deux modules ? | Par des événements : cohérence à terme, écouteurs idempotents, et l'outbox pour la fiabilité (à faire). | ADR 0013 |
| Quand ne pas faire de DDD ? | Pour un CRUD simple ou un prototype : ici, le catalogue. | [sous-domaines.md](sous-domaines.md) |
| L'inversion des dépendances, un exemple ? | La Réservation définit le port `Participants` ; le contexte Comptes l'implémente. Le détail dépend de la règle, pas l'inverse. | `participants.port.ts`, `participants-reservation.adapter.ts` |
| Les doubles réservations ? | Option B : unité de travail, verrou sur le planning du professeur, `Creneau.chevauche`, et une colonne de version. | ADR 0014 |

## Le lien avec la sécurité

Pour un profil infra et cyber, plusieurs choix sont aussi des arguments de sécurité :
- **Moindre privilège dans le code :** la réservation ne voit qu'un `Eleve` avec son identifiant, jamais le hash du mot de passe ni le rôle.
- **Couches anti-corruption devant les services externes :** Stripe et SendGrid passent par des ports, et la signature du webhook est vérifiée avant tout traitement.
- **Idempotence :** un webhook rejoué n'encaisse pas deux fois, et c'est la contrainte unique en base qui le garantit.
- **Règles vérifiées automatiquement :** une architecture lisible, et contrôlée à chaque push, est une architecture qu'on peut auditer.
