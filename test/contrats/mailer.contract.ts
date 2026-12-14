import { Mailer } from '../../src/notifications/mail/mailer.port.js';

const message = { to: 'a@test.fr', subject: 'Sujet', html: '<p>x</p>', text: 'x' };

/** Ce que tout Mailer doit garantir (LSP, leçon 3.3). À exécuter sur chaque implémentation. */
export function contratMailer(nom: string, creer: () => Mailer) {
  describe(`contrat Mailer : ${nom}`, () => {
    it('accepte un message complet', async () => {
      await expect(creer().send(message)).resolves.toBeUndefined();
    });

    it('refuse un destinataire vide', async () => {
      await expect(creer().send({ ...message, to: '' })).rejects.toThrow();
    });
  });
}
