/**
 * Port défini par la compta : d'où viennent les cours payés. La compta ne connaît ni la table
 * des cours ni TypeORM ; c'est la réservation qui fournit l'implémentation (DIP, chapitre 03).
 */
export abstract class SourceComptable {
  abstract coursPayesEntre(debut: Date, fin: Date): Promise<{ prixEnCentimes: number }[]>;
}
