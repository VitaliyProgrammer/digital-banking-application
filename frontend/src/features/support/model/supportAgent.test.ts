import { supportAgentOf } from './supportAgent';

describe('supportAgentOf', () => {
  it('keeps one name for a ticket and uses all ten over many tickets', () => {
    const ids = Array.from({ length: 500 }, () => crypto.randomUUID());

    expect(ids.map(supportAgentOf)).toEqual(ids.map(supportAgentOf));
    expect(new Set(ids.map(supportAgentOf)).size).toBe(10);
  });
});
