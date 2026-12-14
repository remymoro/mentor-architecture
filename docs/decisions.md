# Décisions d'architecture (ADR)

Chaque décision importante est notée ici : le contexte, la décision, ses conséquences. Une décision n'est jamais effacée : si elle change, une nouvelle entrée la remplace. Au chapitre 10, chacune deviendra un fichier dans `docs/decisions/`.

## 0001 : l'identifiant d'un cours reste un entier attribué par la base

*Chapitre 05, statut : accepté.*

**Contexte.** La leçon 5.3 propose que l'entité du domaine reçoive son identifiant à la création (un UUID), pour ne pas dépendre de la base. La table `course` utilise un entier auto-incrémenté, référencé par la table des paiements traités et par les URL de l'API (`/courses/:id`).

**Décision.** On garde l'entier. `Cours.reserver()` crée un cours sans identifiant ; c'est `CoursRepository.enregistrer()` qui renvoie le cours avec l'identifiant attribué par la base.

**Conséquences.**
- Pas de migration de données, et l'API ne change pas.
- L'entité dépend un peu de la persistance : un cours qui vient d'être réservé n'a pas encore d'identifiant (`id: undefined`), et le cas d'usage doit utiliser le cours renvoyé par le repository.
- Le port `GenerateurId` de la leçon 5.5 n'est pas nécessaire pour l'instant.

## 0002 : la notification du professeur passe par un port provisoire

*Chapitre 05, statut : remplacé par l'ADR 0013 au chapitre 09.*

**Contexte.** La leçon 5.5 laisse la notification de côté (« elle viendra par un événement du domaine au chapitre 09 »). Mais le professeur était prévenu par email à chaque réservation depuis `v0-depart`, et le comportement ne doit pas changer.

**Décision.** Le cas d'usage `ReserverUnCours` appelle un port `NotificationsReservation`, défini dans `application/ports/`. Le module branche le `Notifier` existant derrière ce port (`useExisting`).

**Conséquences.** Le cas d'usage reste pur, et le professeur est toujours prévenu. Au chapitre 09, le cours produira un événement `SeanceReservee` et ce port disparaîtra.

## 0003 : les erreurs métier gardent les codes HTTP de `v0-depart`

*Chapitre 05, statut : accepté.*

**Contexte.** L'exemple de filtre de la leçon 5.5 traduit « réservation dans le passé » et « durée invalide » en 422. `v0-depart` répondait 400, et la leçon 5.6 demande que les tests e2e passent sans modification.

**Décision.** `ErreursMetierFilter` traduit ces deux erreurs en 400, `ANNONCE_INTROUVABLE` en 404, `RESERVATION_RESERVEE_AUX_ELEVES` en 403 et `TRANSITION_INVALIDE` en 409. Le corps de la réponse contient désormais un `code` stable en plus du message.

**Conséquences.** Les clients de l'API ne voient pas de différence de statut. Passer à 422 serait un changement d'API à annoncer, pas un refactoring.

## 0004 : les cas d'usage n'ont pas de décorateur NestJS

*Chapitre 05, statut : accepté.*

**Contexte.** La leçon 6.3 discute le compromis : `@Injectable()` sur les cas d'usage, ou un assemblage par `useFactory`.

**Décision.** Pas de décorateur : `ReserverUnCours` est enregistré avec `useFactory` dans `reservation.module.ts`.

**Conséquences.** `src/reservation/application/` n'importe rien de NestJS, ce que vérifie `grep -rn "@nestjs\|typeorm" src/reservation/domain src/reservation/application`. En contrepartie, chaque cas d'usage demande une factory dans le module.

*Complément au chapitre 06 :* les quatre cas d'usage de la réservation et celui de la facturation suivent la même règle. Pour limiter la répétition, `reservation.module.ts` utilise une petite fonction `casDUsage(Classe, [ports…])` qui écrit la factory. Depuis le chapitre 06, ce n'est plus un `grep` qui le vérifie mais la règle `application-sans-adapters` de dependency-cruiser, lancée par la CI.

## 0005 : les transactions passent par le port `UniteDeTravail`, avec nestjs-cls

*Chapitre 06, statut : accepté.*

**Contexte.** Un paiement confirmé écrit deux choses : l'événement Stripe traité et le cours payé. C'est tout ou rien. Avant, `PaymentsService` ouvrait lui-même une transaction TypeORM (`dataSource.transaction`) et manipulait l'entité TypeORM du cours, qui appartient à un autre composant.

**Décision.**
- Le cas d'usage `EnregistrerUnPaiement` demande l'atomicité au port `UniteDeTravail` (leçon 6.1). Il ne sait pas ce qu'est une transaction SQL.
- L'adapter `ClsUniteDeTravail` utilise `nestjs-cls` et `@nestjs-cls/transactional` : la transaction est rangée dans le contexte asynchrone. `TypeOrmCoursRepository` et `TypeOrmEvenementsTraites` écrivent par `TransactionHost`, donc dans la transaction en cours s'il y en a une.
- Le doublon d'un événement n'est pas vérifié par une lecture préalable : on insère, et la clé primaire de `processed_event` refuse la seconde copie. L'adapter traduit cette erreur en `EvenementDejaTraiteError`, la transaction perdante est annulée, et le cas d'usage répond « déjà traité ».

**Conséquences.**
- `test/facturation/transaction-paiement.spec.ts` prouve l'annulation sur une vraie base : on force la seconde écriture à échouer, puis on relit les deux tables.
- Les repositories de la réservation dépendent de `TransactionHost`, une bibliothèque de plus dans les adapters. Le domaine et les cas d'usage n'en savent rien.
- Pas d'appel réseau dans la transaction : l'email « paiement confirmé » part après, depuis l'adapter du webhook (provisoire, chapitre 09).

## 0006 : la concurrence réelle se teste sur MariaDB

*Chapitre 06, statut : accepté.*

**Contexte.** La leçon 6.5 demande de tester deux copies simultanées du même message. SQLite en mémoire n'a qu'une connexion, donc deux transactions simultanées y sont impossibles (« cannot start a transaction within a transaction »).

**Décision.** Sur SQLite, on teste ce qui fait la garantie : une seconde copie échoue à l'insertion et la transaction est annulée. Le test des deux copies simultanées est noté `it.todo`, à écrire contre MariaDB (`docker compose up`).

**Conséquences.** Tant que ce test n'existe pas, la garantie en concurrence repose sur la clé primaire de `processed_event`, et non sur un test.

## 0007 : la compta lit les cours payés par son propre port

*Chapitre 06, statut : accepté.*

**Contexte.** `ExportComptableService` interrogeait directement la table des cours avec l'entité TypeORM de la réservation. La leçon 6.5 demande qu'aucun fichier hors de `adapters/persistance/` n'importe `CoursOrmEntity`.

**Décision.** La compta définit le port `SourceComptable` (« les cours payés entre deux dates »). L'adapter de lecture de la réservation, `ConsultationCours`, l'implémente, et `ReservationModule` assemble le service de la compta. Le `ComptaModule` disparaît.

**Conséquences.** La compta ne dépend plus de rien : c'est la réservation qui dépend d'elle, dans un seul sens. Le seul fichier hors de `adapters/persistance/` qui cite `CoursOrmEntity` est `reservation.module.ts`, le « main » du composant, pour `TypeOrmModule.forFeature`.

## 0008 : le cas d'usage sert lui-même de port pilote

*Chapitre 07, statut : accepté.*

**Contexte.** La leçon 7.2 laisse le choix : le contrôleur dépend de la classe `ReserverUnCours`, ou d'une interface `PourReserverUnCours` qu'elle implémente.

**Décision.** Pas d'interface côté pilote. Chaque cas d'usage n'a qu'une implémentation, et les tests de l'API (type 2) utilisent le vrai cas d'usage avec des adapters pilotés en mémoire.

**Conséquences.** Moins de fichiers. Si un jour on veut tester un adapter pilote sans le métier, on ajoutera l'interface à ce moment-là.

## 0009 : la persistance de la réservation est un paramètre de son module

*Chapitre 07, statut : accepté.*

**Contexte.** La leçon 7.5 demande de pouvoir tester l'API sans base. `ReservationModule` importait `TypeOrmModule.forFeature`, qui exige une connexion. Remplacer le module de persistance dans un test (`overrideModule`) échoue, parce que `ReservationModule` le réexporte : Nest refuse d'exporter un module qui n'est plus importé.

**Décision.**
- Les adapters TypeORM de la réservation sont dans `ReservationPersistanceModule`.
- `ReservationModule.avec(persistance)` est un module dynamique ; sans argument, il branche la persistance TypeORM. Les appels sont mémorisés : un même argument renvoie le même objet, donc une seule instance du module, même s'il est importé par plusieurs modules (application, facturation, fermeture de compte).
- Le test de l'API passe `ReservationPersistanceEnMemoireModule.avec(...)` et remplace les autres modules pilotés (`AnnouncesModule`, `UsersModule`, `NotificationsModule`) avec `overrideModule`.

**Conséquences.**
- `npm test` couvre le métier et l'API sans base ni Docker ; `npm run test:integration` couvre les adapters sur base réelle et les parcours de bout en bout. La CI lance les deux.
- Le test de l'API vérifie 400 et non 422 pour une date passée ou une durée invalide, comme l'ADR 0003.
- Les tests e2e gardent quelques vérifications d'erreurs (400, 403) qui doublonnent le test de l'API. On les garde comme filet de sécurité pendant la refonte ; ils pourront être allégés au chapitre 10.

## 0010 : le langage du domaine change, l'API et la base ne changent pas

*Chapitre 08, statut : accepté.*

**Contexte.** Le glossaire (`docs/glossaire.md`) adopte le langage de la leçon 8.2 : une offre, une séance, réservée, acceptée, réglée, annulée. Renommer la table `course` demanderait une migration ; renommer les routes ou les champs JSON casserait les clients de l'API.

**Décision.** Option prudente de la leçon 8.7 : le langage change dans le domaine et les cas d'usage, et les adapters traduisent.
- Statuts : `reservee`, `acceptee`, `reglee`, `annulee` dans le domaine ; `pending`, `confirmed`, `paid`, `cancelled` en base et dans le JSON. La correspondance est écrite une seule fois, `STATUT_EXTERNE`, dans `consultation-seances.port.ts`, et utilisée par le mapper de persistance.
- Routes, corps de requête et réponses restent ceux de v0-depart (`/courses`, `announceId`). Le contrôleur traduit `announceId` en `offreId`.
- Les codes d'erreur (`ANNONCE_INTROUVABLE`, `COURS_INTROUVABLE`) et les messages des services NestJS classiques restent ceux de l'API. Les messages des erreurs du domaine, eux, parlent maintenant de séance.
- `ExportComptableService` et sa route rejoignent la Facturation. `GET /courses/revenue` doit être enregistrée avant `GET /courses/:id`, sinon « revenue » est lu comme un identifiant : `FacturationModule` est importé avant `ReservationModule` dans `AppModule`, et `test/compta.e2e-spec.ts` vérifie l'ordre.

**Conséquences.**
- Les clients de l'API ne voient pas de différence, sauf le texte de quelques messages d'erreur métier.
- Deux vocabulaires coexistent, chacun à sa place : le domaine parle le langage du métier, les adapters parlent celui des contrats extérieurs. La traduction a un endroit précis.
- L'ordre des modules dans `AppModule` compte désormais ; le test de la compta le protège.
- Le chapitre 08 tient en un commit, comme les autres (règle du dépôt), et non en une suite de petits commits comme le suggère la leçon 8.7.

## 0011 : l'agrégat Séance reste immuable, ses événements voyagent avec lui

*Chapitre 09, statut : accepté.*

**Contexte.** La leçon 9.2 écrit un agrégat qui modifie son propre statut, et la leçon 9.4 une méthode `tirerEvenements()` qui vide la liste. Notre `Seance` renvoie une nouvelle copie à chaque transition depuis le chapitre 02. La leçon accepte les deux approches.

**Décision.** On garde l'immuable. Chaque transition (`accepter`, `regler`, `annuler`) renvoie une nouvelle séance qui porte les événements produits depuis son chargement (`seance.evenements`). Une séance qui vient d'être réservée n'a pas encore d'identifiant (ADR 0001) : ses événements sont gardés « en attente d'identifiant » et deviennent publiables quand le repository renvoie la séance avec `enregistreeSous(id, version)`.

**Conséquences.** Les cas d'usage publient `seanceEnregistree.evenements` après l'enregistrement. Pas de liste à vider : la copie est jetée après la publication. Le statut reste privé, et les règles ne peuvent pas être contournées.

## 0012 : Montant est un noyau partagé

*Chapitre 09, statut : accepté.*

**Contexte.** La Réservation (prix d'une séance) et la Facturation (remboursement) ont besoin du même objet-valeur `Montant` (leçons 9.1 et 9.5). La règle `pas-d-acces-interne-entre-composants` interdit à un contexte d'importer le domaine d'un autre.

**Décision.** `Montant` vit dans `src/partage/domain/` : un **noyau partagé** (leçon 8.5), petit et modifié d'un commun accord. La règle d'architecture l'autorise explicitement. `Creneau` et les identifiants restent dans la Réservation.

**Conséquences.** Un couplage assumé, limité à un objet sans dépendance. Tout ajout dans `src/partage/` doit être une décision écrite ici.

## 0013 : les contextes communiquent par un bus d'événements ; la Réservation règle elle-même sa séance

*Chapitre 09, statut : accepté. Remplace l'ADR 0002.*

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

## 0014 : pas de double réservation, option B, avec verrou et version

*Chapitre 09, statut : accepté.*

**Contexte.** Un professeur ne doit pas avoir deux séances qui se chevauchent. La leçon 9.2 propose l'option A (un agrégat Planning) ou l'option B (vérifier dans le cas d'usage et protéger en base).

**Décision.** Option B. `ReserverUneSeance` ouvre une unité de travail, verrouille le planning du professeur (`verrouillerPlanning` : `SELECT … FOR UPDATE` sur sa ligne avec MariaDB), lit les séances voisines et demande à `Creneau.chevauche` s'il y a conflit ; sinon il enregistre. En cas de conflit, la réponse est 409 `CRENEAU_INDISPONIBLE`. Une colonne `version` (`@VersionColumn`) ajoute le verrouillage optimiste : une mise à jour faite sur une version périmée est refusée (409 `CONFLIT_DE_VERSION`).

**Conséquences.**
- La règle reste dans le domaine (`Creneau.chevauche`) ; le repository ne fait que présélectionner les séances proches.
- Sur SQLite, il n'y a qu'une connexion : le verrou est inutile, et la vraie course entre deux réservations ne se teste que sur MariaDB (test noté `it.todo`).
- La colonne `version` apparaît dans le JSON des séances : c'est un champ ajouté, aucun champ n'est retiré.

## 0015 : une séance réglée ne s'annule pas ; le remboursement est prêt, mais pas branché

*Chapitre 09, statut : accepté.*

**Contexte.** La leçon 9.2 interdit d'annuler une séance réglée. La leçon 9.6 demande de rembourser une séance annulée si elle était réglée. Ce choix est métier (point chaud n° 3).

**Décision.**
- On garde la règle de la leçon 9.2 : annuler une séance réglée répond toujours 409. On ajoute la règle qu'une séance déjà commencée ne s'annule pas.
- `PolitiqueDeRemboursement` (service du domaine), `RembourserUneSeance` (cas d'usage) et `PaymentGateway.refund` (API Refunds de Stripe, vérifiée en décembre 2026) sont écrits et testés, mais aucun écouteur ne les appelle encore.
- L'annulation automatique ignore les séances déjà commencées (point chaud n° 5).

**Conséquences.** L'API ne change pas pour les clients. Le jour où le métier décide qu'une séance réglée peut être annulée, il suffira d'autoriser la transition et d'ajouter l'écouteur `SeanceAnnulee` dans la Facturation.
