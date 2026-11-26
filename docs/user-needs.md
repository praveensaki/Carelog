# User needs

Every feature, test and eval case in Carelog traces back to one of these needs by its ID.
Tests name the need in their `describe` block (for example `describe('N-02 …')`).

> **Status: draft hypotheses.** These come from desk research and my own assumptions. They are
> validated and rewritten after the interviews in [research/interview-guide.md](research/interview-guide.md).
> Record the evidence for each need in the table at the bottom, and change or remove needs that
> the interviews don't support.

| ID | As a… | I need to… | So that… | Implemented in |
|----|-------|-----------|----------|----------------|
| N-01 | person managing ongoing care | describe my situation in my own words, in a conversation | I don't have to learn forms or medical terms | `apps/api/src/chat`, `apps/mobile/src/app/(tabs)/index.tsx` |
| N-02 | person managing ongoing care | have the assistant remember my medications, symptoms and appointments | I don't have to repeat myself every time | `apps/api/src/agent/tools.ts`, `apps/api/src/profile` |
| N-03 | user | see and correct everything the assistant remembers about me | I can trust what it knows and fix mistakes | `apps/api/src/profile/profile.controller.ts`, `(tabs)/profile.tsx` |
| N-04 | patient before a visit | choose exactly what to share with my clinic, review it, then share it myself | nothing about me leaves the app without my consent | `apps/api/src/visits`, `(tabs)/visit.tsx` |
| N-05 | user describing something serious | be told clearly to call 112 or 1177 | I get real help instead of chatting with an app | `apps/api/src/safety/red-flags.ts`, `chat.service.ts` |
| N-06 | user | export or delete all my data | I stay in control of my data (GDPR art. 17 and 20) | `apps/api/src/users/users.controller.ts`, `settings.tsx` |
| N-07 | product team | only ever handle synthetic data in this prototype | no real patient data is put at risk | onboarding consent, `CreateUserDto` |

## Evidence from interviews

| Need | Participants who raised it (P1–P5) | Quote or observation | Decision |
|------|-----------------------------------|----------------------|----------|
| N-01 | | | |
| N-02 | | | |
| N-03 | | | |
| N-04 | | | |
| N-05 | | | |
| N-06 | | | |
| N-07 | (team need, not from interviews) | | |
