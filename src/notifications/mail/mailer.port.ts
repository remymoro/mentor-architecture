export interface MailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
}

/** Port : ce dont Mentor a besoin pour envoyer un email (cours NestJS, chapitre 18). */
export abstract class Mailer {
  abstract send(message: MailMessage): Promise<void>;
}
