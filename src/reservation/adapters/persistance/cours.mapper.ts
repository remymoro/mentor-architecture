import { Cours } from '../../domain/cours.js';
import type { CoursOrmEntity } from './cours.orm-entity.js';

/** Entité TypeORM -> entité du domaine. L'entité TypeORM doit avoir ses relations chargées. */
export function versDomaine(orm: CoursOrmEntity): Cours {
  return Cours.restaurer({
    id: orm.id,
    eleveId: orm.student.id,
    professeurId: orm.announce.teacher.id,
    annonceId: orm.announce.id,
    debut: orm.startsAt,
    dureeEnMinutes: orm.durationMinutes,
    prixEnCentimes: orm.priceInCents,
    statut: orm.status,
    referencePaiement: orm.paymentReference,
  });
}

/** Reporte sur l'entité TypeORM ce qui peut changer après la création : statut et référence de paiement. */
export function appliquer(orm: CoursOrmEntity, cours: Cours): CoursOrmEntity {
  orm.status = cours.statut;
  orm.paymentReference = cours.referencePaiement;
  return orm;
}
