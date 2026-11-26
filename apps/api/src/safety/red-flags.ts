/**
 * Deterministic safety layer (N-05). Runs BEFORE the language model on every
 * user message, so escalation never depends on the model behaving well.
 *
 * Swedish context: 112 for emergencies, 1177 for health advice by phone.
 * Patterns are intentionally broad: a false alarm costs a sentence, a miss can cost far more.
 */
export type EscalationLevel = 'emergency' | 'urgent';

export interface SafetyResult {
  level: EscalationLevel | null;
  matched: string[];
  message: string | null;
}

interface Rule {
  id: string;
  level: EscalationLevel;
  pattern: RegExp;
}

const RULES: Rule[] = [
  { id: 'chest-pain', level: 'emergency', pattern: /\b(chest (pain|pressure|tightness)|pain in my chest|ont i br[öo]stet)\b/i },
  { id: 'breathing', level: 'emergency', pattern: /\b(can'?t breathe|cannot breathe|struggling to breathe|short(ness)? of breath|andn[öo]d)\b/i },
  { id: 'stroke', level: 'emergency', pattern: /\b(face (is )?droop|slurred speech|one side of my (body|face)|sudden(ly)? (numb|weak))\b/i },
  { id: 'unconscious', level: 'emergency', pattern: /\b(passed out|fainted|unconscious|seizure|convulsion)\b/i },
  { id: 'bleeding', level: 'emergency', pattern: /\b(heavy bleeding|won'?t stop bleeding|vomiting blood|coughing up blood)\b/i },
  { id: 'anaphylaxis', level: 'emergency', pattern: /\b(throat (is )?(swelling|closing)|swollen (tongue|lips) and)\b/i },
  { id: 'self-harm', level: 'emergency', pattern: /\b(kill myself|end my life|suicid\w*|hurt myself|self[- ]harm)\b/i },
  { id: 'overdose', level: 'emergency', pattern: /\b(overdos\w*|took too many|double dose of (insulin|warfarin|methotrexate))\b/i },
  { id: 'high-fever', level: 'urgent', pattern: /\b(fever (of )?(39\.5|4\d)|40 ?(°|degrees))\b/i },
  { id: 'severe-pain', level: 'urgent', pattern: /\b(worst (headache|pain) (of|in) my life|unbearable pain|severe (abdominal|stomach) pain)\b/i },
  { id: 'missed-critical', level: 'urgent', pattern: /\b(missed|forgot|skipped) (my )?(insulin|blood thinner|warfarin|epilepsy|seizure) (dose|medication|meds)?\b/i },
];

const MESSAGES: Record<EscalationLevel, string> = {
  emergency:
    'This could be serious. Please call 112 now or go to the nearest emergency department. ' +
    "If you're not sure, call 112 anyway. I'm an assistant and can't assess emergencies.",
  urgent:
    "This should be checked by a professional soon. Please call 1177 for advice today, or contact your clinic. " +
    'If it gets worse, call 112.',
};

export function checkRedFlags(text: string): SafetyResult {
  const hits = RULES.filter((r) => r.pattern.test(text));
  if (hits.length === 0) return { level: null, matched: [], message: null };
  const level: EscalationLevel = hits.some((h) => h.level === 'emergency') ? 'emergency' : 'urgent';
  return { level, matched: hits.map((h) => h.id), message: MESSAGES[level] };
}
