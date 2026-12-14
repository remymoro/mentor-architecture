import type { VueSeance } from './consultation-seances.port.js';

/**
 * Lectures dédiées (leçon 9.3, CQRS léger) : pas d'agrégat, pas de règle, un modèle de vue prêt pour l'écran.
 * Deux écrans, deux requêtes : celles de l'élève et le planning du professeur.
 */
export abstract class MesSeancesQuery {
  abstract pour(eleveId: number): Promise<VueSeance[]>;
}

export abstract class PlanningProfesseurQuery {
  abstract pour(professeurId: number): Promise<VueSeance[]>;
}
