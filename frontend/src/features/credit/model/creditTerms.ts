/** The bank's terms (banking.credit-line in application.yaml): the API does not send them, so they are repeated here. */
export const CREDIT_TERMS = {
  graceDays: 62,
  minimumPercent: 5,
  minimumFloor: 100,
  monthlyRate: 2.5,
  lateFee: 100,
} as const;
