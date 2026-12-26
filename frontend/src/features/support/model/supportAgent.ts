/** The names the bank's employees answer under. The real one is not shown to the client. */
const AGENTS = [
  'olena',
  'andrii',
  'mariia',
  'dmytro',
  'iryna',
  'maksym',
  'sofiia',
  'taras',
  'nataliia',
  'bohdan',
] as const;

export type SupportAgent = (typeof AGENTS)[number];

/** Random from ticket to ticket, but the same within one: a ticket is handled by one employee. */
export function supportAgentOf(ticketId: string): SupportAgent {
  const sum = [...ticketId].reduce((total, character) => total + character.charCodeAt(0), 0);
  return AGENTS[sum % AGENTS.length] ?? AGENTS[0];
}
