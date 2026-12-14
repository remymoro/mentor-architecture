import { BadRequestException, ConflictException, Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CoursOrmEntity } from '../reservation/adapters/persistance/cours.orm-entity.js';
import { appliquer, versDomaine } from '../reservation/adapters/persistance/cours.mapper.js';
import { ConsultationCoursService } from '../reservation/consultation-cours.service.js';
import { TransitionInvalideError } from '../reservation/domain/erreurs.js';
import { Notifier } from '../notifications/notifier.js';
import { PaymentGateway } from './payment-gateway.port.js';
import type { PaymentEvent } from './payment-gateway.port.js';
import { ProcessedEvent } from './processed-event.entity.js';

@Injectable()
export class PaymentsService {
  private readonly logger = new Logger(PaymentsService.name);

  constructor(
    private readonly gateway: PaymentGateway,
    private readonly courses: ConsultationCoursService,
    private readonly notifier: Notifier,
    private readonly dataSource: DataSource,
  ) {}

  async createCheckout(studentId: number, courseId: number) {
    const course = await this.courses.findOneForUser(studentId, courseId);
    if (course.student.id !== studentId) throw new ConflictException('Seul l\'élève peut payer ce cours');
    if (!versDomaine(course).estPayable()) throw new ConflictException('Le cours doit être confirmé par le professeur');

    return this.gateway.createCheckout({
      courseId: course.id,
      amountInCents: course.priceInCents,
      description: `Cours de ${course.announce.subject.name} (${course.durationMinutes} min)`,
      customerEmail: course.student.email,
      idempotencyKey: `checkout-course-${course.id}`,
    });
  }

  async handleWebhook(rawBody: Buffer, signature: string): Promise<void> {
    let event: PaymentEvent;
    try {
      event = this.gateway.parseWebhook(rawBody, signature);
    } catch {
      throw new BadRequestException('Signature du webhook invalide');
    }
    if (event.type !== 'payment-confirmed') return;

    const paidCourse = await this.markPaid(event);
    if (paidCourse) {
      await this.notifier.paiementConfirme({
        emailEleve: paidCourse.student.email,
        matiere: paidCourse.announce.subject.name,
        prixEnCentimes: paidCourse.priceInCents,
        debut: paidCourse.startsAt,
      });
    }
  }

  /** Marque le cours payé et l'événement traité dans la même transaction. Renvoie null si rien à faire. */
  private markPaid(event: Extract<PaymentEvent, { type: 'payment-confirmed' }>): Promise<CoursOrmEntity | null> {
    return this.dataSource.transaction(async (manager) => {
      if (await manager.findOneBy(ProcessedEvent, { id: event.id })) return null;
      await manager.insert(ProcessedEvent, { id: event.id });

      const course = await manager.findOneBy(CoursOrmEntity, { id: event.courseId });
      if (!course) {
        this.logger.warn(`Paiement reçu pour un cours inconnu (${event.courseId})`);
        return null;
      }
      try {
        return await manager.save(appliquer(course, versDomaine(course).payer(event.reference)));
      } catch (erreur) {
        if (!(erreur instanceof TransitionInvalideError)) throw erreur;
        this.logger.warn(`Paiement reçu pour le cours ${event.courseId}, non payable : ${erreur.message}`);
        return null;
      }
    });
  }
}
