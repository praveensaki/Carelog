import { createTool } from '@mastra/core/tools';
import { z } from 'zod';
import { ProfileService } from '../profile/profile.service.js';

/**
 * Tools the agent uses to remember things (N-02). The user id never comes from the
 * model: it is read from the request context, so the model cannot write to another user.
 */
export interface CarelogRequestContext {
  userId: string;
  profileUpdated: boolean;
}

function ctx(requestContext: { get: (k: string) => unknown; set: (k: string, v: unknown) => void }) {
  const userId = requestContext.get('userId');
  if (typeof userId !== 'string') throw new Error('userId missing from request context');
  return { userId, markUpdated: () => requestContext.set('profileUpdated', true) };
}

export function buildTools(profile: ProfileService) {
  const remember_medication = createTool({
    id: 'remember_medication',
    description: 'Save or update a medication the user says they take. Only use values the user stated.',
    inputSchema: z.object({
      name: z.string().min(1).describe('Medication name as the user wrote it'),
      dose: z.string().optional().describe('e.g. "500 mg"; omit if not stated'),
      schedule: z.string().optional().describe('e.g. "twice a day"; omit if not stated'),
    }),
    execute: async (input, { requestContext }) => {
      const { userId, markUpdated } = ctx(requestContext as never);
      const m = await profile.addMedication(userId, input, 'chat');
      markUpdated();
      return { saved: true, id: m.id };
    },
  });

  const forget_medication = createTool({
    id: 'forget_medication',
    description: 'Remove a medication the user says they no longer take.',
    inputSchema: z.object({ name: z.string().min(1) }),
    execute: async ({ name }, { requestContext }) => {
      const { userId, markUpdated } = ctx(requestContext as never);
      const removed = await profile.removeMedicationByName(userId, name);
      if (removed) markUpdated();
      return { removed };
    },
  });

  const remember_symptom = createTool({
    id: 'remember_symptom',
    description: 'Log a symptom the user describes. Do not interpret or diagnose it.',
    inputSchema: z.object({
      description: z.string().min(1).describe("Short description in the user's words"),
      severity: z.number().int().min(1).max(5).optional().describe('1 mild to 5 severe, only if the user indicated it'),
      notedOn: z.string().optional().describe('YYYY-MM-DD; omit for today'),
    }),
    execute: async (input, { requestContext }) => {
      const { userId, markUpdated } = ctx(requestContext as never);
      const s = await profile.addSymptom(userId, input, 'chat');
      markUpdated();
      return { saved: true, id: s.id };
    },
  });

  const remember_appointment = createTool({
    id: 'remember_appointment',
    description: 'Save an upcoming appointment. Ask for the date and time if the user did not give them.',
    inputSchema: z.object({
      title: z.string().min(1).describe('e.g. "Diabetes check-up"'),
      clinic: z.string().optional(),
      startsAt: z.string().describe('ISO 8601 date-time, Europe/Stockholm'),
    }),
    execute: async (input, { requestContext }) => {
      const { userId, markUpdated } = ctx(requestContext as never);
      if (Number.isNaN(new Date(input.startsAt).getTime())) return { saved: false, reason: 'invalid date' };
      const a = await profile.addAppointment(userId, input, 'chat');
      markUpdated();
      return { saved: true, id: a.id };
    },
  });

  return { remember_medication, forget_medication, remember_symptom, remember_appointment };
}
