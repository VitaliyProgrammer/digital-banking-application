import { z } from 'zod';
import { amountSchema } from '@/features/payments/model/transferSchema';

/** From one kopiyka, as an ordinary transfer; whether there is enough money, the bank decides. */
export const jarTransferSchema = z.object({ amount: amountSchema('iban') });

export type JarTransferInput = z.input<typeof jarTransferSchema>;
export type JarTransferOutput = z.output<typeof jarTransferSchema>;
