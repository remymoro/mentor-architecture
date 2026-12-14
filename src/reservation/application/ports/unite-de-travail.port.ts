/** Port (leçon 6.1) : exécuter un travail de façon atomique. Tout est enregistré, ou rien. */
export abstract class UniteDeTravail {
  abstract executer<T>(travail: () => Promise<T>): Promise<T>;
}
