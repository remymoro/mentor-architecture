import { Injectable } from '@nestjs/common';
import { Participants } from '../reservation/index.js';
import type { Eleve } from '../reservation/index.js';
import { UsersService } from './users.service.js';

/**
 * Adapter : le contexte Comptes répond à la Réservation « ce compte est-il un élève ? »
 * (hôte ouvert, leçon 8.5). Il traduit un compte en élève, sans exposer le rôle ni le hash.
 */
@Injectable()
export class ParticipantsReservationAdapter extends Participants {
  constructor(private readonly users: UsersService) {
    super();
  }

  async eleve(id: number): Promise<Eleve | null> {
    const user = await this.users.findById(id);
    return user?.role === 'student' ? { id: user.id as Eleve['id'] } : null;
  }
}
