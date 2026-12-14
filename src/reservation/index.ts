/**
 * Contrat public du composant réservation (leçon 6.4). Les autres composants importent d'ici,
 * jamais un fichier interne. Uniquement du TypeScript pur : ni NestJS, ni TypeORM.
 * Pour l'assemblage NestJS, les autres modules importent ReservationModule.
 */
export { Cours } from './domain/cours.js';
export type { EtatCours, StatutCours } from './domain/cours.js';
export { ErreurMetier, TransitionInvalideError } from './domain/erreurs.js';
// Ports que d'autres composants implémentent pour la réservation (DIP, chapitre 03).
export { AnnuaireUtilisateurs } from './application/ports/annuaire-utilisateurs.port.js';
export type { InfosUtilisateur } from './application/ports/annuaire-utilisateurs.port.js';
export { Catalogue } from './application/ports/catalogue.port.js';
export type { AnnoncePourReservation } from './application/ports/catalogue.port.js';
// Ports que la réservation offre aux autres composants.
export { Horloge } from './application/ports/horloge.port.js';
export { CoursRepository } from './application/ports/cours.repository.js';
export { LectureCours } from './application/ports/lecture-cours.port.js';
export type { CoursAPayer } from './application/ports/lecture-cours.port.js';
