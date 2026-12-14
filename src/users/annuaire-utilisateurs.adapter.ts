import { Injectable } from '@nestjs/common';
import { AnnuaireUtilisateurs } from '../reservation/application/ports/annuaire-utilisateurs.port.js';
import type { InfosUtilisateur } from '../reservation/application/ports/annuaire-utilisateurs.port.js';
import { UsersService } from './users.service.js';

@Injectable()
export class AnnuaireUtilisateursAdapter extends AnnuaireUtilisateurs {
  constructor(private readonly users: UsersService) {
    super();
  }

  async trouver(id: number): Promise<InfosUtilisateur | null> {
    const user = await this.users.findById(id);
    // Trois champs, jamais le hash : moindre privilège dans le code.
    return user ? { id: user.id, email: user.email, role: user.role } : null;
  }
}
