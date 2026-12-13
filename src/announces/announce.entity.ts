import { Column, CreateDateColumn, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import type { Relation } from 'typeorm';
import { Level } from '../catalogue/level.entity.js';
import { Subject } from '../catalogue/subject.entity.js';
import { User } from '../users/user.entity.js';

@Entity('announce')
export class Announce {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => Subject, { nullable: false, eager: true })
  subject: Relation<Subject>;

  @ManyToOne(() => Level, { nullable: false, eager: true })
  level: Relation<Level>;

  @ManyToOne(() => User, { nullable: false, eager: true })
  teacher: Relation<User>;

  /** Tarif horaire, en centimes. */
  @Column()
  priceInCents: number;

  @Column({ default: true })
  published: boolean;

  @CreateDateColumn()
  createdAt: Date;
}
