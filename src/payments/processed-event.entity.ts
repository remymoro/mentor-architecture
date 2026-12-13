import { CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

/** Événements de paiement déjà traités : un webhook peut arriver plusieurs fois. */
@Entity('processed_event')
export class ProcessedEvent {
  @PrimaryColumn({ type: 'varchar', length: 255 })
  id: string;

  @CreateDateColumn()
  processedAt: Date;
}
