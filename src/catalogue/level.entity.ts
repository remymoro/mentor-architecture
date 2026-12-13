import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('level')
export class Level {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  name: string;
}
