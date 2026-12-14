/** Ce que la Réservation doit savoir d'une offre, et rien de plus. */
export interface OffrePourReservation {
  id: number;
  publiee: boolean;
  tarifHoraireEnCentimes: number;
  professeurId: number;
  matiere: string;
}

/** Port : consulter le catalogue des offres. Implémenté par le contexte Catalogue (client / fournisseur). */
export abstract class Catalogue {
  abstract offre(id: number): Promise<OffrePourReservation | null>;
}
