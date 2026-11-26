import { Agent } from '@mastra/core/agent';
import { RequestContext } from '@mastra/core/request-context';
import { ProfileService } from '../profile/profile.service.js';
import { CARELOG_INSTRUCTIONS } from './instructions.js';
import { buildTools } from './tools.js';

export interface Turn {
  role: 'user' | 'assistant';
  content: string;
}

export interface Reply {
  text: string;
  profileUpdated: boolean;
}

/** Anything that can answer a chat turn. Lets tests and demo mode swap out the LLM. */
export interface Responder {
  readonly mode: 'llm' | 'demo';
  reply(userId: string, history: Turn[], profileContext: string): Promise<Reply>;
}

export const RESPONDER = Symbol('RESPONDER');

/** Production responder: a Mastra agent with memory tools. */
export class MastraResponder implements Responder {
  readonly mode = 'llm' as const;
  private readonly agent: Agent;

  constructor(profile: ProfileService, model: string) {
    this.agent = new Agent({
      id: 'carelog',
      name: 'Carelog',
      instructions: CARELOG_INSTRUCTIONS,
      model,
      tools: buildTools(profile),
    });
  }

  async reply(userId: string, history: Turn[], profileContext: string): Promise<Reply> {
    const requestContext = new RequestContext();
    requestContext.set('userId', userId);
    requestContext.set('profileUpdated', false);

    const result = await this.agent.generate(
      [
        {
          role: 'system',
          content: `Today is ${new Date().toISOString().slice(0, 10)}.\nWhat you currently know about this user:\n${profileContext}`,
        },
        ...history.map((t) =>
          t.role === 'user' ? { role: 'user' as const, content: t.content } : { role: 'assistant' as const, content: t.content },
        ),
      ],
      { requestContext, maxSteps: 5 },
    );
    return { text: result.text.trim(), profileUpdated: requestContext.get('profileUpdated') === true };
  }
}

/**
 * Offline responder used when no model API key is configured, so the app can be
 * demoed and tested without cost. It understands a few simple sentence patterns.
 */
export class DemoResponder implements Responder {
  readonly mode = 'demo' as const;

  constructor(private readonly profile: ProfileService) {}

  async reply(userId: string, history: Turn[]): Promise<Reply> {
    const last = [...history].reverse().find((t) => t.role === 'user')?.content ?? '';

    const med = last.match(/\bI (?:take|am taking|'m taking|started)\s+([A-Za-zÅÄÖåäö-]+)(?:\s+(\d+\s?(?:mg|mcg|µg|g|ml|IU|units)))?(?:[ ,]+((?:once|twice|three times|every|in the|at)\b[^.!?]*))?/i);
    if (med) {
      const [, name, dose, schedule] = med;
      await this.profile.addMedication(userId, { name, dose: dose ?? null, schedule: schedule?.trim() ?? null }, 'chat');
      const detail = [dose, schedule?.trim()].filter(Boolean).join(', ');
      return {
        text: `Noted: ${name}${detail ? ` (${detail})` : ''}. I'll keep it in your profile.${dose ? '' : ' What dose do you take?'}`,
        profileUpdated: true,
      };
    }

    const stop = last.match(/\bI (?:stopped|no longer take|don'?t take)\s+([A-Za-zÅÄÖåäö-]+)/i);
    if (stop) {
      const removed = await this.profile.removeMedicationByName(userId, stop[1]);
      return {
        text: removed ? `Okay, I've removed ${stop[1]} from your list.` : `I didn't have ${stop[1]} on your list.`,
        profileUpdated: removed,
      };
    }

    const symptom = last.match(
      /\bI(?: have been| have had|'ve been|'ve had| have| feel| am feeling|'m feeling)\s+(?:feeling\s+)?(?:a |an |some )?([^.!?]{3,80})/i,
    );
    if (symptom) {
      await this.profile.addSymptom(userId, { description: symptom[1].trim() }, 'chat');
      return {
        text: `Thanks for telling me. I've logged "${symptom[1].trim()}" for today. When did it start?`,
        profileUpdated: true,
      };
    }

    return {
      text:
        "I'm running in demo mode, so I only understand simple sentences like \"I take metformin 500 mg twice a day\" " +
        'or "I have a headache". Add a model API key to the API to talk to the full assistant.',
      profileUpdated: false,
    };
  }
}
