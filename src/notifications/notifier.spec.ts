import { NotificationChannel } from './notification-channel.port.js';
import { Notifier } from './notifier.js';

class CanalEnMemoire extends NotificationChannel {
  readonly recus: string[] = [];
  async coursReserve() { this.recus.push('coursReserve'); }
  async paiementConfirme() { this.recus.push('paiementConfirme'); }
}

class CanalEnPanne extends NotificationChannel {
  async coursReserve() { throw new Error('panne'); }
  async paiementConfirme() { throw new Error('panne'); }
}

const paiement = { emailEleve: 'e@test.fr', matiere: 'Maths', prixEnCentimes: 4500, debut: new Date() };

describe('Notifier', () => {
  it('prévient tous les canaux', async () => {
    const a = new CanalEnMemoire();
    const b = new CanalEnMemoire();
    await new Notifier([a, b]).paiementConfirme(paiement);
    expect(a.recus).toEqual(['paiementConfirme']);
    expect(b.recus).toEqual(['paiementConfirme']);
  });

  it('continue quand un canal échoue', async () => {
    const ok = new CanalEnMemoire();
    await expect(new Notifier([new CanalEnPanne(), ok]).paiementConfirme(paiement)).resolves.toBeUndefined();
    expect(ok.recus).toEqual(['paiementConfirme']);
  });
});
