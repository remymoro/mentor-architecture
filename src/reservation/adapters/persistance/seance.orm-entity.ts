import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn, VersionColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Announce } from '../../../catalogue/announce.entity.js';
import { User } from '../../../comptes/user.entity.js';
import type { StatutExterne } from '../../application/ports/consultation-seances.port.js';

/**
 * Forme de la table `course` pour TypeORM. Détail de persistance : le domaine utilise `Seance`.
 * La table et ses valeurs n'ont pas changé depuis v0-depart : le mapper traduit (ADR 0010).
 */
@Entity('course')
export class SeanceOrmEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { nullable: false, eager: true })
  student: Relation<User>;

  @ManyToOne(() => Announce, { nullable: false, eager: true })
  announce: Relation<Announce>;

  /** Début de la séance, en UTC. */
  @Column({ type: 'datetime' })
  startsAt: Date;

  @Column()
  durationMinutes: number;

  /** Prix figé au moment de la réservation, en centimes. */
  @Column()
  priceInCents: number;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: StatutExterne;

  @Column({ type: 'varchar', nullable: true })
  paymentReference: string | null;

  @CreateDateColumn()
  createdAt: Date;

  /** Verrouillage optimiste (leçon 9.2) : incrémentée à chaque modification. Nouvelle colonne au chapitre 09. */
  @VersionColumn()
  version: number;
}
