# 0004 — Les cas d'usage n'ont pas de décorateur NestJS

- Chapitre : 05
- Statut : Accepté

**Contexte.** La leçon 6.3 discute le compromis : `@Injectable()` sur les cas d'usage, ou un assemblage par `useFactory`.

**Décision.** Pas de décorateur : `ReserverUnCours` est enregistré avec `useFactory` dans `reservation.module.ts`.

**Conséquences.** `src/reservation/application/` n'importe rien de NestJS, ce que vérifie `grep -rn "@nestjs\|typeorm" src/reservation/domain src/reservation/application`. En contrepartie, chaque cas d'usage demande une factory dans le module.

*Complément au chapitre 06 :* les quatre cas d'usage de la réservation et celui de la facturation suivent la même règle. Pour limiter la répétition, `reservation.module.ts` utilise une petite fonction `casDUsage(Classe, [ports…])` qui écrit la factory. Depuis le chapitre 06, ce n'est plus un `grep` qui le vérifie mais la règle `application-sans-adapters` de dependency-cruiser, lancée par la CI.
