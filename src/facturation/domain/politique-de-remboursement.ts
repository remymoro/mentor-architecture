import { Montant } from '../../partage/domain/montant.js';

export type Annuleur = 'eleve' | 'professeur';

/**
 * Service du domaine (leçon 9.5) : une règle qui n'appartient à aucun agrégat. Sans état, sans
 * dépendance : il reçoit les dates en paramètres. Les seuils (48 h, 24 h, 50 %) sont l'exemple de la
 * leçon et restent à valider avec le métier (point chaud n° 3 de docs/event-storming.md).
 */
export class PolitiqueDeRemboursement {
  montantRembourse(prix: Montant, debut: Date, annulePar: Annuleur, maintenant: Date): Montant {
    if (annulePar === 'professeur') return prix;
    const heuresAvant = (debut.getTime() - maintenant.getTime()) / 3_600_000;
    if (heuresAvant >= 48) return prix;
    if (heuresAvant >= 24) return prix.proportion(1, 2);
    return Montant.zero();
  }
}
