# Conversation design

The assistant's system instructions live in `apps/api/src/agent/instructions.ts`. Change this
document and that file together.

## Principles

1. **Listen first.** Let the user describe things in their own words (N-01). Ask at most one
   follow-up question per reply, and only when it helps.
2. **Remember out loud.** When the assistant saves something, it says so in plain words, and the
   app shows a "Saved to your health profile" tag (N-02). Nothing is remembered silently.
3. **Never guess.** It doesn't fill in a dose, a date or a medication the user didn't state. It asks.
4. **Never diagnose.** It doesn't say what a symptom "is", or recommend starting, stopping or
   changing a medication. It points to the clinician.
5. **Escalate before the model.** Red-flag messages are caught by deterministic rules *before*
   the language model runs (N-05). Emergencies get a fixed message and call buttons; the model is
   never asked.

## Flows

### Onboarding
Name (optional) → consent to made-up data only (N-07) → empty chat with three example prompts
that show what Carelog understands.

### Remembering
> **User:** I take metformin 500 mg twice a day
> **Carelog:** Noted: metformin 500 mg, twice a day. I'll keep it in your profile.
> *(tag: Saved to your health profile)*

> **User:** I started a new pill for blood pressure
> **Carelog:** Thanks. What's it called, and what dose do you take? *(nothing saved yet)*

### Escalation

| Level | Example triggers | Response |
|-------|------------------|----------|
| Emergency | chest pain, can't breathe, stroke signs, overdose, self-harm | Fixed message, "Call 112" and "Call 1177" buttons. The model is not called. |
| Urgent | fever of 40 °C, missed insulin or blood thinner, worst headache of my life | 1177 advice shown first, then the model's normal reply. |

### Follow-up
When the user opens the app before an appointment, the My health tab shows the next visit with
a "Prepare" shortcut to the visit-prep card.

## Tone

Warm, short and plain: no more than about 90 words, no jargon unless the user uses it first, and
replies in the user's language (Swedish or English).
