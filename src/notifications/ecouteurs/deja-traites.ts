/**
 * Mémoire des événements déjà traités par les écouteurs (leçon 9.4 : écouteurs idempotents).
 * En mémoire, parce que le bus est dans le même processus et ne redistribue pas un événement.
 * Avec une outbox ou une file de messages, elle deviendrait une table, comme processed_event (ADR 0013).
 */
export class EvenementsDejaTraites {
  private readonly cles = new Set<string>();

  /** Vrai la première fois qu'on voit cette clé, faux ensuite. */
  premiereFois(cle: string): boolean {
    if (this.cles.has(cle)) return false;
    this.cles.add(cle);
    if (this.cles.size > 10_000) this.cles.delete(this.cles.values().next().value!);
    return true;
  }
}
