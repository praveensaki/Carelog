/** Typed client for the Carelog API (apps/api). */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000').replace(/\/$/, '');

export type Source = 'chat' | 'manual';
export type Escalation = 'emergency' | 'urgent' | null;

export interface Medication { id: string; name: string; dose: string | null; schedule: string | null; source: Source; createdAt: string }
export interface Symptom { id: string; description: string; severity: number | null; notedOn: string; source: Source; createdAt: string }
export interface Appointment { id: string; title: string; clinic: string | null; startsAt: string; source: Source; createdAt: string }
export interface Message { id: string; role: 'user' | 'assistant'; content: string; escalation: Escalation; createdAt: string }
export interface Profile { medications: Medication[]; symptoms: Symptom[]; appointments: Appointment[] }
export interface VisitSummary { id: string; body: string; status: 'draft' | 'shared'; appointmentId: string | null; createdAt: string; sharedAt: string | null }
export interface ChatResult { reply: Message; escalation: Escalation; profileUpdated: boolean; mode: 'llm' | 'demo' }
export interface User { id: string; displayName: string | null; consentedAt: string }

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, userId: string | null, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (userId) headers['x-user-id'] = userId;
  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, { ...init, headers });
  } catch {
    throw new ApiError(0, `Can't reach Carelog at ${API_URL}. Is the API running?`);
  }
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message;
    throw new ApiError(res.status, msg ?? `Request failed (${res.status})`);
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

export const api = {
  createUser: (displayName?: string) =>
    request<User>('/users', null, { method: 'POST', body: JSON.stringify({ displayName, acceptSyntheticDataOnly: true }) }),
  me: (u: string) => request<User>('/me', u),
  exportData: (u: string) => request<unknown>('/me/export', u),
  deleteMe: (u: string) => request<void>('/me', u, { method: 'DELETE' }),

  history: (u: string) => request<Message[]>('/chat', u),
  send: (u: string, text: string) => request<ChatResult>('/chat', u, { method: 'POST', body: JSON.stringify({ text }) }),

  profile: (u: string) => request<Profile>('/profile', u),
  addMedication: (u: string, m: { name: string; dose?: string; schedule?: string }) =>
    request<Medication>('/profile/medications', u, { method: 'POST', body: JSON.stringify(m) }),
  addSymptom: (u: string, s: { description: string; severity?: number }) =>
    request<Symptom>('/profile/symptoms', u, { method: 'POST', body: JSON.stringify(s) }),
  addAppointment: (u: string, a: { title: string; clinic?: string; startsAt: string }) =>
    request<Appointment>('/profile/appointments', u, { method: 'POST', body: JSON.stringify(a) }),
  remove: (u: string, kind: 'medications' | 'symptoms' | 'appointments', id: string) =>
    request<void>(`/profile/${kind}/${id}`, u, { method: 'DELETE' }),

  createSummary: (u: string, s: { appointmentId?: string; medicationIds: string[]; symptomIds: string[]; questions: string[]; note?: string }) =>
    request<VisitSummary>('/visit-summaries', u, { method: 'POST', body: JSON.stringify(s) }),
  markShared: (u: string, id: string) => request<VisitSummary>(`/visit-summaries/${id}/share`, u, { method: 'POST' }),
};
