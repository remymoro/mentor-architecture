/**
 * Objet-valeur Montant (leçon 9.1), en centimes d'euro. Noyau partagé (leçon 8.5, ADR 0012) :
 * la Réservation (prix d'une séance) et la Facturation (remboursement) parlent du même argent.
 * Immuable, valide dès sa création, comparé par sa valeur. Le formatage « 45,00 € » reste dans les adapters.
 */
export class MontantInvalideError extends Error {
  readonly code = 'MONTANT_INVALIDE';
}

export class Montant {
  private constructor(readonly centimes: number) {}

  static enCentimes(centimes: number): Montant {
    if (!Number.isInteger(centimes) || centimes < 0) throw new MontantInvalideError(`Montant invalide : ${centimes}`);
    return new Montant(centimes);
  }

  static zero(): Montant {
    return new Montant(0);
  }

  ajouter(autre: Montant): Montant {
    return new Montant(this.centimes + autre.centimes);
  }

  /** Une part du montant (ex. 90/60 d'un tarif horaire, 1/2 d'un prix), arrondie au centime le plus proche. */
  proportion(numerateur: number, denominateur: number): Montant {
    return Montant.enCentimes(Math.round((this.centimes * numerateur) / denominateur));
  }

  egal(autre: Montant): boolean {
    return this.centimes === autre.centimes;
  }
}
