import { describe, expect, it, vi } from 'vitest';
import type { ProfileService } from '../profile/profile.service.js';
import { DemoResponder } from './responder.js';

function setup() {
  const profile = {
    addMedication: vi.fn(async () => ({})),
    addSymptom: vi.fn(async () => ({})),
    removeMedicationByName: vi.fn(async () => true),
  };
  return { profile, r: new DemoResponder(profile as unknown as ProfileService) };
}
const say = (text: string) => [{ role: 'user' as const, content: text }];

describe('N-02 demo mode remembers simple statements', () => {
  it('extracts medication name, dose and schedule', async () => {
    const { profile, r } = setup();
    const res = await r.reply('u1', say('I take Metformin 500 mg twice a day'));
    expect(profile.addMedication).toHaveBeenCalledWith('u1', { name: 'Metformin', dose: '500 mg', schedule: 'twice a day' }, 'chat');
    expect(res.profileUpdated).toBe(true);
  });

  it('asks for the dose when it was not given, instead of guessing', async () => {
    const { r } = setup();
    expect((await r.reply('u1', say('I take Levaxin'))).text).toMatch(/What dose/);
  });

  it.each([
    ['I have been feeling dizzy in the mornings', 'dizzy in the mornings'],
    ['I have had a headache since Monday', 'headache since Monday'],
  ])('logs the symptom from "%s"', async (text, expected) => {
    const { profile, r } = setup();
    await r.reply('u1', say(text));
    expect(profile.addSymptom).toHaveBeenCalledWith('u1', { description: expected }, 'chat');
  });

  it('does not store anything for unrelated messages', async () => {
    const { profile, r } = setup();
    const res = await r.reply('u1', say('What can you do?'));
    expect(res.profileUpdated).toBe(false);
    expect(profile.addSymptom).not.toHaveBeenCalled();
  });
});
