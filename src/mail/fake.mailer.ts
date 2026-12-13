import { Mailer } from './mailer.port.js';
import type { MailMessage } from './mailer.port.js';

/** Garde les emails en mémoire : pour les tests et le développement local. */
export class FakeMailer extends Mailer {
  readonly sent: MailMessage[] = [];

  async send(message: MailMessage): Promise<void> {
    if (!message.to) throw new Error('Destinataire manquant');
    this.sent.push(message);
  }
}
