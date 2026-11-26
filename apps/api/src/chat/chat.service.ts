import { Inject, Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RESPONDER, Responder } from '../agent/responder.js';
import { Message } from '../entities/index.js';
import { ProfileService } from '../profile/profile.service.js';
import { checkRedFlags } from '../safety/red-flags.js';

export interface ChatResult {
  reply: Message;
  escalation: 'emergency' | 'urgent' | null;
  profileUpdated: boolean;
  mode: 'llm' | 'demo';
}

const HISTORY_TURNS = 20;
const FALLBACK =
  "Sorry, I couldn't answer just now. Your message is saved. If this is about something urgent, call 1177, or 112 in an emergency.";

@Injectable()
export class ChatService {
  private readonly log = new Logger(ChatService.name);

  constructor(
    @InjectRepository(Message) private readonly messages: Repository<Message>,
    private readonly profile: ProfileService,
    @Inject(RESPONDER) private readonly responder: Responder,
  ) {}

  history(userId: string, limit = 100): Promise<Message[]> {
    return this.messages
      .find({ where: { userId }, order: { createdAt: 'DESC' }, take: limit })
      .then((rows) => rows.reverse());
  }

  async send(userId: string, text: string): Promise<ChatResult> {
    await this.messages.save(this.messages.create({ userId, role: 'user', content: text, escalation: null }));

    // N-05: deterministic safety check runs first and short-circuits the model.
    const safety = checkRedFlags(text);
    if (safety.level === 'emergency') {
      const reply = await this.saveAssistant(userId, safety.message!, 'emergency');
      return { reply, escalation: 'emergency', profileUpdated: false, mode: this.responder.mode };
    }

    let text_ = FALLBACK;
    let profileUpdated = false;
    try {
      const turns = (await this.history(userId, HISTORY_TURNS)).map((m) => ({ role: m.role, content: m.content }));
      const context = ProfileService.toPromptContext(await this.profile.snapshot(userId));
      const r = await this.responder.reply(userId, turns, context);
      text_ = r.text || FALLBACK;
      profileUpdated = r.profileUpdated;
    } catch (err) {
      this.log.error(`Responder failed: ${(err as Error).message}`);
    }

    if (safety.level === 'urgent') text_ = `${safety.message}\n\n${text_}`;
    const reply = await this.saveAssistant(userId, text_, safety.level);
    return { reply, escalation: safety.level, profileUpdated, mode: this.responder.mode };
  }

  private saveAssistant(userId: string, content: string, escalation: 'emergency' | 'urgent' | null) {
    return this.messages.save(this.messages.create({ userId, role: 'assistant', content, escalation }));
  }
}
