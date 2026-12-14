import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { PublicateurEvenements } from '../../application/ports/publicateur-evenements.port.js';
import type { EvenementSeance } from '../../domain/evenements.js';

/**
 * Adapter du port PublicateurEvenements (leçon 9.4) : le bus d'événements de @nestjs/event-emitter,
 * dans le même processus. Chaque événement est émis sous son type ('SeanceReservee'…), et emitAsync
 * attend les écouteurs. Le remplacer par une file (BullMQ, RabbitMQ) ne toucherait pas au domaine.
 */
@Injectable()
export class EventEmitterPublicateur extends PublicateurEvenements {
  constructor(private readonly bus: EventEmitter2) {
    super();
  }

  async publier(evenements: readonly EvenementSeance[]): Promise<void> {
    for (const evenement of evenements) await this.bus.emitAsync(evenement.type, evenement);
  }
}
