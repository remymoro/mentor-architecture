import { TypeOrmSeanceRepository } from '../../src/reservation/adapters/persistance/typeorm-seance.repository.js';
import { contratSeanceRepository } from '../contrats/seance-repository.contract.js';
import { baseDeTest } from './base-de-test.js';

// Leçon 7.3, type 3 : l'adapter de persistance seul, contre une vraie base, avec le contrat de l'adapter en mémoire.
contratSeanceRepository(`TypeORM (${process.env.TEST_DB ?? 'sqlite'})`, async () => {
  const base = await baseDeTest([TypeOrmSeanceRepository]);
  return {
    depot: base.module.get(TypeOrmSeanceRepository),
    eleveId: base.eleve.id, professeurId: base.prof.id, offreId: base.annonce.id,
    fermer: base.fermer,
  };
});
