import { z } from 'zod';
import { isIsoDate } from '@/shared/lib/calendar';
import { isoDate, kyivToday } from '@/shared/lib/kyivTime';

/** The bank's limits (OpenBusinessRequestDto). */
const NAME_MAX = 150;
const KVED_MAX = 10;
const TAX_ID = /^\d{10}$/;
const KVED = /^\d{2}\.\d{2}$/;

export const businessSchema = z.object({
  name: z.string().trim().min(1, 'validation.required').max(NAME_MAX, 'validation.tooLong'),
  taxId: z.string().trim().min(1, 'validation.required').regex(TAX_ID, 'validation.taxId'),
  // Typed in one field: "62.01, 62.02".
  kvedCodes: z
    .string()
    .trim()
    .min(1, 'validation.required')
    .transform((text) => text.split(/[\s,;]+/).filter(Boolean))
    .refine((codes) => codes.every((code) => KVED.test(code)), 'validation.kved')
    .refine((codes) => codes.length <= KVED_MAX, 'validation.kvedMax'),
  taxGroup: z.enum(['GROUP_1', 'GROUP_2', 'GROUP_3']),
  vatPayer: z.boolean(),
  registeredOn: z
    .string()
    .min(1, 'validation.required')
    .refine(isIsoDate, { error: 'validation.date', abort: true })
    // ISO dates compare as text.
    .refine((date) => date <= isoDate(kyivToday(new Date())), 'validation.notFuture'),
});

export type BusinessFormInput = z.input<typeof businessSchema>;
export type BusinessFormOutput = z.output<typeof businessSchema>;
