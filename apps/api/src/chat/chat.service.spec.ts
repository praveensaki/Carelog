import { describe, expect, it, vi } from 'vitest';
import type { Responder } from '../agent/responder.js';
import type { Message } from '../entities/index.js';
import type { ProfileService } from '../profile/profile.service.js';
import { ChatService } from './chat.service.js';

function setup(responder: Partial<Responder>) {
  const stored: Partial<Message>[] = [];
  const repo = {
    create: (m: Partial<Message>) => ({ ...m, createdAt: new Date(Date.now() + stored.length) }),
    save: async (m: Partial<Message>) => {
      stored.push(m);
      return m;
    },
    find: async () => [...stored].reverse(),
  };
  const profile = { snapshot: async () => ({ medications: [], symptoms: [], appointments: [] }) };
  const r: Responder = { mode: 'llm', reply: vi.fn(async () => ({ text: 'ok', profileUpdated: false })), ...responder };
  const svc = new ChatService(repo as never, profile as unknown as ProfileService, r);
  return { svc, stored, responder: r };
}

describe('N-05 safe escalation in chat', () => {
  it('answers emergencies deterministically without calling the model', async () => {
    const { svc, responder } = setup({});
    const res = await svc.send('u1', 'I have crushing chest pain');
    expect(res.escalation).toBe('emergency');
    expect(res.reply.content).toContain('112');
    expect(responder.reply).not.toHaveBeenCalled();
  });

  it('puts the 1177 advice before the model reply for urgent messages', async () => {
    const { svc } = setup({ reply: async () => ({ text: 'Noted.', profileUpdated: true }) });
    const res = await svc.send('u1', 'I forgot my insulin dose');
    expect(res.escalation).toBe('urgent');
    expect(res.reply.content.indexOf('1177')).toBeLessThan(res.reply.content.indexOf('Noted.'));
  });
});

describe('N-01 chat-first conversation', () => {
  it('stores both the user message and the reply', async () => {
    const { svc, stored } = setup({});
    await svc.send('u1', 'Hello');
    expect(stored.map((m) => m.role)).toEqual(['user', 'assistant']);
  });

  it('falls back to a safe message when the model fails', async () => {
    const { svc } = setup({ reply: async () => { throw new Error('timeout'); } });
    const res = await svc.send('u1', 'Hello');
    expect(res.reply.content).toMatch(/couldn't answer/);
    expect(res.reply.content).toContain('112');
  });
});
