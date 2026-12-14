import { TypeOrmCoursRepository } from '../../src/reservation/adapters/persistance/typeorm-cours.repository.js';
import { contratCoursRepository } from '../contrats/cours-repository.contract.js';
import { baseDeTest } from './base-de-test.js';

// Leçon 7.3, type 3 : l'adapter de persistance seul, contre une vraie base, avec le contrat de l'adapter en mémoire.
contratCoursRepository(`TypeORM (${process.env.TEST_DB ?? 'sqlite'})`, async () => {
  const base = await baseDeTest([TypeOrmCoursRepository]);
  return {
    depot: base.module.get(TypeOrmCoursRepository),
    eleveId: base.eleve.id, professeurId: base.prof.id, annonceId: base.annonce.id,
    fermer: base.fermer,
  };
});
