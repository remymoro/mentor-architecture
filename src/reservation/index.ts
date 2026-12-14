/**
 * Contrat public du contexte Réservation (langage publié, leçons 6.4 et 8.5). Les autres contextes
 * importent d'ici, jamais un fichier interne. Uniquement du TypeScript pur : ni NestJS, ni TypeORM.
 * Depuis le chapitre 09, l'entité Seance n'en fait plus partie : les autres contextes réagissent à ses
 * événements et lisent des données simples.
 */
// Les événements du domaine, auxquels les autres contextes s'abonnent.
export { cleEvenement } from './domain/evenements.js';
export type {
  EvenementDuDomaine, EvenementSeance, SeanceAcceptee, SeanceAnnulee, SeanceReglee, SeanceReservee,
} from './domain/evenements.js';
export type { Eleve } from './domain/participants.js';
export { ErreurMetier } from './domain/erreurs.js';
// Ports que d'autres contextes implémentent pour la Réservation (DIP, chapitre 03).
export { Participants } from './application/ports/participants.port.js';
export { Catalogue } from './application/ports/catalogue.port.js';
export type { OffrePourReservation } from './application/ports/catalogue.port.js';
// Ports que la Réservation offre aux autres contextes.
export { Horloge } from './application/ports/horloge.port.js';
export { LectureSeances } from './application/ports/lecture-seances.port.js';
export type { SeanceARegler, SeancePourNotification } from './application/ports/lecture-seances.port.js';
