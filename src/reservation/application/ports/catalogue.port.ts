/** Ce que la réservation doit savoir d'une annonce, et rien de plus. */
export interface AnnoncePourReservation {
  id: number;
  publiee: boolean;
  tarifHoraireEnCentimes: number;
  professeurId: number;
  matiere: string;
}

/** Port : consulter le catalogue des annonces. Implémenté par le module announces. */
export abstract class Catalogue {
  abstract annonce(id: number): Promise<AnnoncePourReservation | null>;
}
