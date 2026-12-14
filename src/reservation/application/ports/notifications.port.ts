export interface SeanceReserveeNotification {
  emailProfesseur: string;
  matiere: string;
  debut: Date;
  dureeEnMinutes: number;
}

/**
 * Port : prévenir que quelque chose s'est passé. Provisoire : au chapitre 09, il sera
 * remplacé par des événements du domaine (voir docs/decisions.md, ADR 0002).
 */
export abstract class NotificationsReservation {
  abstract seanceReservee(notification: SeanceReserveeNotification): Promise<void>;
}
