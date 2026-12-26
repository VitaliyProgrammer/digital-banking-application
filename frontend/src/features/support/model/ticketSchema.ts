import { z } from 'zod';

/** The bank's limits (OpenTicketRequestDto). */
const SUBJECT_MAX = 120;
export const MESSAGE_MAX = 2000;

export const ticketSchema = z.object({
  subject: z.string().trim().min(1, 'validation.required').max(SUBJECT_MAX, 'validation.tooLong'),
  message: z.string().trim().min(1, 'validation.required').max(MESSAGE_MAX, 'validation.tooLong'),
});

export type TicketFormValues = z.infer<typeof ticketSchema>;
