import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { ReglerUneSeance } from '../../application/regler-une-seance.js';

/**
 * Ce que la Réservation attend d'un message « paiement confirmé ». Elle ne l'importe pas de la
 * Facturation : elle décrit le contrat qu'elle accepte (couche anti-corruption, leçon 8.5), et
 * test/contrats/paiement-confirme.contract.spec.ts vérifie que la Facturation le respecte. Ainsi la
 * Réservation n'importe rien de la Facturation (leçon 9.6, étape 6).
 */
export interface PaiementConfirmeRecu {
  type: 'PaiementConfirme';
  seanceId: number;
  referencePaiement: string;
}

/** Adapter pilote (leçon 7.2) : un événement de la Facturation déclenche le cas d'usage ReglerUneSeance. */
@Injectable()
export class PaiementConfirmeListener {
  private readonly logger = new Logger(PaiementConfirmeListener.name);

  constructor(private readonly reglerUneSeance: ReglerUneSeance) {}

  @OnEvent('PaiementConfirme')
  async quand(message: PaiementConfirmeRecu): Promise<void> {
    try {
      await this.reglerUneSeance.executer({ seanceId: message.seanceId, referencePaiement: message.referencePaiement });
    } catch (erreur) {
      // Séance inconnue, pas encore acceptée ou déjà réglée : on le note, Stripe n'a rien à refaire.
      this.logger.warn(`Paiement reçu pour la séance ${message.seanceId}, non réglée : ${(erreur as Error).message}`);
    }
  }
}
