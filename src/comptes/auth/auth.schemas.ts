import { z } from 'zod';

export const registerSchema = z.object({
  email: z.email(),
  password: z.string().min(12).max(128),
  role: z.enum(['student', 'teacher']).default('student'),
});
export type RegisterBody = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.email(),
  password: z.string().max(128),
});
export type LoginBody = z.infer<typeof loginSchema>;
