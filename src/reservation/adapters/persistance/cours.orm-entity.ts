import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Announce } from '../../../announces/announce.entity.js';
import { User } from '../../../users/user.entity.js';
import type { StatutCours } from '../../domain/cours.js';

/**
 * Forme de la table `course` pour TypeORM. Détail de persistance : le domaine utilise `Cours`.
 * Seuls la classe et son dossier ont changé au chapitre 05 ; la table est la même.
 */
@Entity('course')
export class CoursOrmEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { nullable: false, eager: true })
  student: Relation<User>;

  @ManyToOne(() => Announce, { nullable: false, eager: true })
  announce: Relation<Announce>;

  /** Début du cours, en UTC. */
  @Column({ type: 'datetime' })
  startsAt: Date;

  @Column()
  durationMinutes: number;

  /** Prix figé au moment de la réservation, en centimes. */
  @Column()
  priceInCents: number;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: StatutCours;

  @Column({ type: 'varchar', nullable: true })
  paymentReference: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
