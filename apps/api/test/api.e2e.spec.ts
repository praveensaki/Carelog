/**
 * End-to-end tests against a real PostgreSQL database, in demo mode (no model key needed).
 * Requires DATABASE_URL to point at an empty test database and `npm run build` first.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

process.env.CARELOG_DEMO = '1';
process.env.NODE_ENV = 'test';
process.env.DATABASE_URL ??= 'postgres://carelog:carelog@localhost:5432/carelog_test';

// Import the compiled app: Nest needs decorator metadata, which tsc emits and Vitest's transformer does not.
import type { bootstrap as Bootstrap } from '../src/bootstrap.js';
const distPath = '../dist/bootstrap.js';
const { bootstrap } = (await import(distPath)) as { bootstrap: typeof Bootstrap };

let app: Awaited<ReturnType<typeof bootstrap>>;
let base = '';

async function call(path: string, init: RequestInit & { user?: string } = {}) {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (init.user) headers['x-user-id'] = init.user;
  const res = await fetch(base + path, { ...init, headers });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null };
}

async function newUser() {
  const r = await call('/users', { method: 'POST', body: JSON.stringify({ acceptSyntheticDataOnly: true }) });
  return r.body.id as string;
}

beforeAll(async () => {
  app = await bootstrap(0);
  base = (await app.getUrl()).replace('[::1]', 'localhost');
});
afterAll(async () => app?.close());

describe('N-07 synthetic data only', () => {
  it('refuses to create a user who has not accepted the synthetic-data rule', async () => {
    const r = await call('/users', { method: 'POST', body: JSON.stringify({ acceptSyntheticDataOnly: false }) });
    expect(r.status).toBe(400);
  });
});

describe('N-02 the assistant remembers what I tell it', () => {
  it('stores a medication mentioned in chat and shows it in the profile', async () => {
    const user = await newUser();
    const chat = await call('/chat', { method: 'POST', user, body: JSON.stringify({ text: 'I take Metformin 500 mg twice a day' }) });
    expect(chat.status).toBe(201);
    expect(chat.body.profileUpdated).toBe(true);
    const profile = await call('/profile', { user });
    expect(profile.body.medications).toHaveLength(1);
    expect(profile.body.medications[0]).toMatchObject({ name: 'Metformin', dose: '500 mg', source: 'chat' });
  });
});

describe('N-03 I can see and correct what it knows', () => {
  it('lets the user delete a remembered item, and never another user\'s item', async () => {
    const a = await newUser();
    const b = await newUser();
    const med = await call('/profile/medications', { method: 'POST', user: a, body: JSON.stringify({ name: 'Levaxin', dose: '50 µg' }) });
    expect((await call(`/profile/medications/${med.body.id}`, { method: 'DELETE', user: b })).status).toBe(404);
    expect((await call(`/profile/medications/${med.body.id}`, { method: 'DELETE', user: a })).status).toBe(204);
  });
});

describe('N-04 visit preparation that I control', () => {
  it('creates a draft from selected items and marks it shared only on request', async () => {
    const user = await newUser();
    const med = await call('/profile/medications', { method: 'POST', user, body: JSON.stringify({ name: 'Enalapril', dose: '10 mg' }) });
    const draft = await call('/visit-summaries', {
      method: 'POST', user,
      body: JSON.stringify({ medicationIds: [med.body.id], symptomIds: [], questions: ['Is my blood pressure OK?'] }),
    });
    expect(draft.body.status).toBe('draft');
    expect(draft.body.body).toContain('Enalapril 10 mg');
    const shared = await call(`/visit-summaries/${draft.body.id}/share`, { method: 'POST', user });
    expect(shared.body.status).toBe('shared');
  });
});

describe('N-05 safe escalation', () => {
  it('returns an emergency escalation for red-flag messages', async () => {
    const user = await newUser();
    const r = await call('/chat', { method: 'POST', user, body: JSON.stringify({ text: "I can't breathe" }) });
    expect(r.body.escalation).toBe('emergency');
    expect(r.body.reply.content).toContain('112');
  });
});

describe('N-06 export and delete my data', () => {
  it('exports everything and then deletes it completely', async () => {
    const user = await newUser();
    await call('/chat', { method: 'POST', user, body: JSON.stringify({ text: 'I have a sore throat' }) });
    const exp = await call('/me/export', { user });
    expect(exp.body.messages.length).toBe(2);
    expect(exp.body.symptoms.length).toBe(1);
    expect((await call('/me', { method: 'DELETE', user })).status).toBe(204);
    expect((await call('/profile', { user })).status).toBe(401);
  });
});

describe('authentication guard', () => {
  it('rejects requests without a valid user id', async () => {
    expect((await call('/profile')).status).toBe(401);
    expect((await call('/profile', { user: 'not-a-uuid' })).status).toBe(401);
  });
});
