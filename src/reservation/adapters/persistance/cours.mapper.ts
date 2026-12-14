import type { EtatCours } from '../../domain/cours.js';
import { CoursOrmEntity } from './cours.orm-entity.js';

/**
 * Conversions entre l'état d'un cours et la forme de la table (leçon 6.1).
 * Répétitives, mais c'est ici, et seulement ici, que la forme de la table est connue.
 */
export function versOrm(etat: EtatCours): CoursOrmEntity {
  const ligne = new CoursOrmEntity();
  if (etat.id !== undefined) ligne.id = etat.id;
  // Les relations ne sont désignées que par leur identifiant : TypeORM n'en garde que la clé étrangère.
  ligne.student = { id: etat.eleveId } as CoursOrmEntity['student'];
  ligne.announce = { id: etat.annonceId, teacher: { id: etat.professeurId } } as CoursOrmEntity['announce'];
  ligne.startsAt = new Date(etat.debut);
  ligne.durationMinutes = etat.dureeEnMinutes;
  ligne.priceInCents = etat.prixEnCentimes;
  ligne.status = etat.statut;
  ligne.paymentReference = etat.referencePaiement;
  ligne.createdAt = new Date(etat.reserveLe);
  return ligne;
}

/** La ligne doit avoir ses relations chargées (elles le sont toujours : `eager: true`). */
export function versDomaine(ligne: CoursOrmEntity): EtatCours {
  return {
    id: ligne.id,
    eleveId: ligne.student.id,
    professeurId: ligne.announce.teacher.id,
    annonceId: ligne.announce.id,
    debut: new Date(ligne.startsAt),
    dureeEnMinutes: ligne.durationMinutes,
    prixEnCentimes: ligne.priceInCents,
    statut: ligne.status,
    referencePaiement: ligne.paymentReference,
    reserveLe: new Date(ligne.createdAt),
  };
}
