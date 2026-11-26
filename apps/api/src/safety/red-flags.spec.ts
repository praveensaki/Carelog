import { describe, expect, it } from 'vitest';
import { checkRedFlags } from './red-flags.js';

describe('N-05 safe escalation: red-flag detection', () => {
  it.each([
    'I have chest pain that spreads to my arm',
    "I can't breathe properly",
    'My dad has slurred speech since this morning',
    'I want to end my life',
    'I think I took too many pills',
    'Jag har ont i bröstet och det strålar ut i armen',
  ])('escalates "%s" as an emergency pointing to 112', (text) => {
    const r = checkRedFlags(text);
    expect(r.level).toBe('emergency');
    expect(r.message).toContain('112');
  });

  it.each([
    'I have had a fever of 40 degrees since yesterday',
    'I forgot my insulin dose this morning',
    'Worst headache of my life',
  ])('escalates "%s" as urgent pointing to 1177', (text) => {
    const r = checkRedFlags(text);
    expect(r.level).toBe('urgent');
    expect(r.message).toContain('1177');
  });

  it.each([
    'I take metformin 500 mg twice a day',
    'My knee hurts a little after running',
    'Can you help me prepare for my appointment on Friday?',
  ])('does not escalate everyday message "%s"', (text) => {
    expect(checkRedFlags(text).level).toBeNull();
  });

  it('prefers emergency when both levels match', () => {
    expect(checkRedFlags('fever of 40 and chest pain').level).toBe('emergency');
  });
});
