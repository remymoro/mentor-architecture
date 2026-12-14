import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import type { PaiementConfirme } from '../../domain/evenements.js';
import { PublicateurEvenements } from '../../application/ports/publicateur-evenements.port.js';

/** Adapter du port PublicateurEvenements de la Facturation : le même bus que la Réservation (leçon 9.4). */
@Injectable()
export class EventEmitterPublicateur extends PublicateurEvenements {
  constructor(private readonly bus: EventEmitter2) {
    super();
  }

  async publier(evenements: readonly PaiementConfirme[]): Promise<void> {
    for (const evenement of evenements) await this.bus.emitAsync(evenement.type, evenement);
  }
}
