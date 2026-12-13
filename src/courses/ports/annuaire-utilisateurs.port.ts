/** Ce que le module des cours a besoin de savoir d'un utilisateur, et rien de plus (ISP). */
export interface InfosUtilisateur {
  id: number;
  email: string;
  role: 'student' | 'teacher' | 'admin';
}

/** Port défini côté utilisateur (les cours), implémenté par le module users. */
export abstract class AnnuaireUtilisateurs {
  abstract trouver(id: number): Promise<InfosUtilisateur | null>;
}
