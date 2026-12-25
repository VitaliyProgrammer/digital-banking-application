/** As printed on the card: "**** **** **** 2048" → "•••• •••• •••• 2048". */
export function printedNumber(maskedNumber: string): string {
  return maskedNumber.replace(/\*/g, '•');
}
