import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Horloge, LectureCours } from '../reservation/index.js';
import { UsersService } from '../users/users.service.js';

/**
 * Fermer un compte touche deux modules : les comptes et les cours.
 * Plutôt que de faire dépendre users de la réservation (et inversement), ce module
 * de plus haut niveau dépend des deux (leçon 4.3, solution 2 : un nouveau composant).
 */
@Injectable()
export class FermetureCompteService {
  constructor(
    private readonly users: UsersService,
    private readonly cours: LectureCours,
    private readonly horloge: Horloge,
  ) {}

  async fermer(userId: number): Promise<void> {
    if (!(await this.users.findById(userId))) throw new NotFoundException('Utilisateur introuvable');
    if (await this.cours.aDesCoursAVenir(userId, this.horloge.maintenant())) {
      throw new ConflictException('Impossible de supprimer un compte avec des cours à venir');
    }
    await this.users.delete(userId);
  }
}
