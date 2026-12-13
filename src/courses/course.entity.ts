import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Announce } from '../announces/announce.entity.js';
import { User } from '../users/user.entity.js';

export type CourseStatus = 'pending' | 'confirmed' | 'cancelled' | 'paid';

@Entity('course')
export class Course {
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
  status: CourseStatus;

  @Column({ type: 'varchar', nullable: true })
  paymentReference: string | null;

  @CreateDateColumn()
  createdAt: Date;
}
