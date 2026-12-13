import { Course } from './course.entity.js';
import type { Cours } from './domain/cours.js';

/** Conversion entre l'entité TypeORM et le type du domaine (chapitre 06 : on fera mieux). */
export const versCours = (course: Course): Cours => ({
  id: course.id,
  statut: course.status,
  prixEnCentimes: course.priceInCents,
  referencePaiement: course.paymentReference,
});

export function appliquer(course: Course, cours: Cours): Course {
  course.status = cours.statut;
  course.paymentReference = cours.referencePaiement;
  return course;
}
