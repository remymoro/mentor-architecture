import { STATUT_EXTERNE } from '../../application/ports/consultation-seances.port.js';
import type { StatutExterne } from '../../application/ports/consultation-seances.port.js';
import type { EtatSeance, StatutSeance } from '../../domain/seance.js';
import { SeanceOrmEntity } from './seance.orm-entity.js';

/** Le chemin inverse de STATUT_EXTERNE : de la valeur en base au langage du domaine. */
const STATUT_DOMAINE = Object.fromEntries(
  Object.entries(STATUT_EXTERNE).map(([domaine, externe]) => [externe, domaine]),
) as Record<StatutExterne, StatutSeance>;

/**
 * Conversions entre l'état d'une séance et la forme de la table (leçon 6.1).
 * C'est ici, et seulement ici, que la forme de la table est connue. Depuis le chapitre 08, c'est
 * aussi ici que le langage du domaine (offre, réservée, acceptée…) rencontre les noms historiques.
 */
export function versOrm(etat: EtatSeance): SeanceOrmEntity {
  const ligne = new SeanceOrmEntity();
  if (etat.id !== undefined) ligne.id = etat.id;
  // Les relations ne sont désignées que par leur identifiant : TypeORM n'en garde que la clé étrangère.
  ligne.student = { id: etat.eleveId } as SeanceOrmEntity['student'];
  ligne.announce = { id: etat.offreId, teacher: { id: etat.professeurId } } as SeanceOrmEntity['announce'];
  ligne.startsAt = new Date(etat.debut);
  ligne.durationMinutes = etat.dureeEnMinutes;
  ligne.priceInCents = etat.prixEnCentimes;
  ligne.status = STATUT_EXTERNE[etat.statut];
  ligne.paymentReference = etat.referencePaiement;
  ligne.createdAt = new Date(etat.reserveLe);
  if (etat.version > 0) ligne.version = etat.version;
  return ligne;
}

/** La ligne doit avoir ses relations chargées (elles le sont toujours : `eager: true`). */
export function versDomaine(ligne: SeanceOrmEntity): EtatSeance {
  return {
    id: ligne.id,
    eleveId: ligne.student.id,
    professeurId: ligne.announce.teacher.id,
    offreId: ligne.announce.id,
    debut: new Date(ligne.startsAt),
    dureeEnMinutes: ligne.durationMinutes,
    prixEnCentimes: ligne.priceInCents,
    statut: STATUT_DOMAINE[ligne.status],
    referencePaiement: ligne.paymentReference,
    reserveLe: new Date(ligne.createdAt),
    version: ligne.version,
  };
}
