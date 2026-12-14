import { TypeOrmEvenementsTraites } from '../../src/facturation/adapters/persistance/typeorm-evenements-traites.js';
import { ProcessedEvent } from '../../src/facturation/adapters/persistance/processed-event.entity.js';
import { EnregistrerUnPaiement } from '../../src/facturation/application/enregistrer-un-paiement.js';
import { ClsUniteDeTravail } from '../../src/reservation/adapters/persistance/cls-unite-de-travail.js';
import { SeanceOrmEntity } from '../../src/reservation/adapters/persistance/seance.orm-entity.js';
import { TypeOrmSeanceRepository } from '../../src/reservation/adapters/persistance/typeorm-seance.repository.js';
import { ReserverUneSeance } from '../../src/reservation/application/reserver-une-seance.js';
import { CreneauIndisponibleError } from '../../src/reservation/domain/erreurs.js';
import type { Seance } from '../../src/reservation/domain/seance.js';
import { HorlogeFixeFacturation, PublicateurFacturationEnMemoire } from '../en-memoire/facturation.js';
import { CatalogueEnMemoire, HorlogeFixe, ParticipantsEnMemoire, PublicateurEnMemoire } from '../en-memoire/reservation.js';
import { baseDeTest } from './base-de-test.js';

/**
 * Leçons 6.5 et 9.2, sur une vraie base (SQLite en mémoire, ou MariaDB avec TEST_DB=mariadb) :
 * les garanties qui reposent sur la base, et pas sur le code.
 */
async function montage() {
  const base = await baseDeTest([TypeOrmSeanceRepository, TypeOrmEvenementsTraites, ClsUniteDeTravail]);
  const depot = base.module.get(TypeOrmSeanceRepository);
  const reserver = (seances = depot) => new ReserverUneSeance(
    seances,
    new CatalogueEnMemoire([{ id: base.annonce.id, publiee: true, tarifHoraireEnCentimes: 3000, professeurId: base.prof.id, matiere: 'Maths' }]),
    new ParticipantsEnMemoire([{ id: base.eleve.id, email: 'eleve@test.fr', role: 'student' }]),
    new HorlogeFixe(new Date('2027-01-10T10:00:00Z')),
    base.module.get(ClsUniteDeTravail),
    new PublicateurEnMemoire(),
  );
  const commande = (debut: string) => ({ eleveId: base.eleve.id, offreId: base.annonce.id, debut: new Date(debut), dureeEnMinutes: 90 });
  const seancesEnBase = () => base.db.getRepository(SeanceOrmEntity).count();
  return { ...base, depot, reserver, commande, seancesEnBase };
}

describe('Facturation : un paiement confirmé, une seule fois', () => {
  it('une copie du message rejouée : la clé unique de la base refuse le doublon, rien n\'est republié', async () => {
    const { module, db, fermer } = await montage();
    const publicateur = new PublicateurFacturationEnMemoire();
    const enregistrer = new EnregistrerUnPaiement(module.get(TypeOrmEvenementsTraites), new HorlogeFixeFacturation(new Date()), publicateur);
    const commande = { evenementId: 'evt_1', seanceId: 1, referencePaiement: 'pi_1' };
    await expect(enregistrer.executer(commande)).resolves.toBe('confirme');
    // Aucune lecture préalable : c'est l'insertion qui échoue.
    await expect(enregistrer.executer(commande)).resolves.toBe('deja-traite');
    expect(await db.getRepository(ProcessedEvent).count()).toBe(1);
    expect(publicateur.publies).toHaveLength(1);
    await fermer();
  });

  // SQLite en mémoire n'a qu'une connexion : deux transactions simultanées y sont impossibles.
  // Ce test-là demande MariaDB (docker compose up), voir docs/decisions.md, ADR 0006.
  it.todo('deux copies du même message en même temps, sur MariaDB : un seul paiement');
});

describe('Réservation : pas de double réservation (option B, leçon 9.2)', () => {
  it('refuse un créneau qui chevauche une séance enregistrée en base', async () => {
    const { reserver, commande, seancesEnBase, fermer } = await montage();
    await reserver().executer(commande('2027-01-12T17:00:00Z'));
    await expect(reserver().executer(commande('2027-01-12T18:00:00Z'))).rejects.toThrow(CreneauIndisponibleError);
    await expect(reserver().executer(commande('2027-01-12T18:30:00Z'))).resolves.toBeDefined();
    expect(await seancesEnBase()).toBe(2);
    await fermer();
  });

  it('si l\'enregistrement échoue, l\'unité de travail est annulée', async () => {
    const { depot, reserver, commande, seancesEnBase, fermer } = await montage();
    // Le vrai repository pour verrouiller et lire, une panne au moment d'écrire.
    const enPanne = Object.create(depot) as TypeOrmSeanceRepository;
    enPanne.enregistrer = async (_seance: Seance) => { throw new Error('panne disque'); };
    await expect(reserver(enPanne).executer(commande('2027-01-12T17:00:00Z'))).rejects.toThrow('panne disque');
    expect(await seancesEnBase()).toBe(0);
    await fermer();
  });

  // Comme pour le paiement : la vraie course entre deux réservations simultanées demande MariaDB,
  // où verrouillerPlanning pose un SELECT … FOR UPDATE (ADR 0014).
  it.todo('deux réservations simultanées sur le même créneau, sur MariaDB : une seule passe');
});
