import { Injectable } from '@nestjs/common';
import { Participants } from '../reservation/index.js';
import type { Eleve, Professeur } from '../reservation/index.js';
import { UsersService } from './users.service.js';

/**
 * Adapter : le contexte Comptes répond à la Réservation « qui est l'élève, qui est le professeur ? »
 * (hôte ouvert, leçon 8.5). Il traduit un compte en participant, sans exposer le rôle ni le hash.
 */
@Injectable()
export class ParticipantsReservationAdapter extends Participants {
  constructor(private readonly users: UsersService) {
    super();
  }

  async eleve(id: number): Promise<Eleve | null> {
    const user = await this.users.findById(id);
    return user?.role === 'student' ? { id: user.id } : null;
  }

  async professeur(id: number): Promise<Professeur | null> {
    const user = await this.users.findById(id);
    return user?.role === 'teacher' ? { id: user.id, email: user.email } : null;
  }
}
