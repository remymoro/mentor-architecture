/**
 * Contrat public du contexte Réservation (leçons 6.4 et 8.5). Les autres contextes importent d'ici,
 * jamais un fichier interne. Uniquement du TypeScript pur : ni NestJS, ni TypeORM.
 * Pour l'assemblage NestJS, les autres modules importent ReservationModule.
 */
export { Seance } from './domain/seance.js';
export type { EtatSeance, StatutSeance } from './domain/seance.js';
export type { Eleve, Professeur } from './domain/participants.js';
export { ErreurMetier, TransitionInvalideError } from './domain/erreurs.js';
// Ports que d'autres contextes implémentent pour la Réservation (DIP, chapitre 03).
export { Participants } from './application/ports/participants.port.js';
export { Catalogue } from './application/ports/catalogue.port.js';
export type { OffrePourReservation } from './application/ports/catalogue.port.js';
// Ports que la Réservation offre aux autres contextes.
export { Horloge } from './application/ports/horloge.port.js';
export { SeanceRepository } from './application/ports/seance.repository.js';
export { LectureSeances } from './application/ports/lecture-seances.port.js';
export type { SeanceARegler } from './application/ports/lecture-seances.port.js';
