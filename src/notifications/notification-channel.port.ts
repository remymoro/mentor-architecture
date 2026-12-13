/** Ce qui s'est passé, dans le langage de Mentor. Les canaux décident comment prévenir. */
export interface CoursReserve {
  emailProfesseur: string;
  matiere: string;
  debut: Date;
  dureeEnMinutes: number;
}

export interface PaiementConfirme {
  emailEleve: string;
  matiere: string;
  prixEnCentimes: number;
  debut: Date;
}

/** Un canal de notification (email, SMS, log…). Ajouter un canal ne modifie pas le Notifier (OCP). */
export abstract class NotificationChannel {
  abstract coursReserve(evenement: CoursReserve): Promise<void>;
  abstract paiementConfirme(evenement: PaiementConfirme): Promise<void>;
}
