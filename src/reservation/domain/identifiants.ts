/**
 * Identifiants typés (leçon 9.1). À l'exécution, de simples nombres (l'entier attribué par la base,
 * ADR 0001) ; à la compilation, TypeScript refuse de passer un EleveId là où on attend un OffreId.
 */
export type SeanceId = number & { readonly __marque: 'SeanceId' };
export type EleveId = number & { readonly __marque: 'EleveId' };
export type ProfesseurId = number & { readonly __marque: 'ProfesseurId' };
export type OffreId = number & { readonly __marque: 'OffreId' };

export const seanceId = (id: number) => id as SeanceId;
export const eleveId = (id: number) => id as EleveId;
export const professeurId = (id: number) => id as ProfesseurId;
export const offreId = (id: number) => id as OffreId;
