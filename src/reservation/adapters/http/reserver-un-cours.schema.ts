import { z } from 'zod';

export const reserverUnCoursSchema = z.object({
  announceId: z.number().int().positive(),
  startsAt: z.iso.datetime({ offset: true }).transform((s) => new Date(s)),
  durationMinutes: z.number().int(),
});

export type ReserverUnCoursBody = z.infer<typeof reserverUnCoursSchema>;
