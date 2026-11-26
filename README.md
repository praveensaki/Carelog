# Carelog

**A chat-first AI health companion that remembers what you tell it and helps you prepare for
your next visit, built from user need to production.**

Carelog lets people describe their medications, symptoms and appointments in their own words.
A Mastra agent remembers what matters, shows everything it knows in one place, and helps the user
put together a visit summary that *they* review and choose to share. A deterministic safety layer
sends anything urgent to 1177 or 112 before the language model is involved.

> ⚠️ **Prototype. Synthetic data only.** Carelog is a student project, not a medical device, and
> does not give medical advice. Never enter real health information.

<p align="center">
  <img src="docs/screenshots/onboarding.png" width="200" alt="Onboarding" />
  <img src="docs/screenshots/chat.png" width="200" alt="Chat that remembers" />
  <img src="docs/screenshots/escalation.png" width="200" alt="Emergency escalation" />
</p>
<p align="center">
  <img src="docs/screenshots/my-health.png" width="200" alt="What Carelog knows" />
  <img src="docs/screenshots/visit-prep.png" width="200" alt="Tap-to-confirm visit prep" />
  <img src="docs/screenshots/visit-summary.png" width="200" alt="Visit summary preview" />
</p>

## What it does

| | Feature | User need |
|---|---------|-----------|
| 💬 | **Chat-first.** Talk in your own words, in English or Swedish. | N-01 |
| 🧠 | **Remembers.** The agent saves medications, symptoms and appointments through tools, and tells you when it does. | N-02 |
| 👀 | **Transparent memory.** "My health" shows everything Carelog knows, tagged *From chat* or *Added by you*, and lets you delete any item. | N-03 |
| 📋 | **Beyond chat.** A tap-to-confirm visit-prep card: pick the visit, confirm each item, add questions, preview, then share. | N-04 |
| 🚨 | **Safe escalation.** Rule-based red-flag detection runs *before* the model, with Call 112 / Call 1177 buttons. | N-05 |
| 🔐 | **Your data.** Export everything as JSON, or delete your account and all data (GDPR art. 17 and 20). | N-06 |
| 🧪 | **Synthetic data only**, enforced at sign-up. | N-07 |

User needs, with the interview evidence behind them, are in [`docs/user-needs.md`](docs/user-needs.md).

## Architecture

```
apps/mobile  Expo (React Native) + TypeScript + Expo Router
   │  HTTPS, X-User-Id
   ▼
apps/api     NestJS 12 (ESM) ──► PostgreSQL (TypeORM)
   │
   ├─ safety/red-flags.ts   deterministic escalation, runs first
   └─ agent/                Mastra Agent + tools (remember_medication, remember_symptom, …)
                            └─ LLM via Mastra model router (default openai/gpt-4o-mini)
```

- **The model can't touch another user's data.** Tools read the user id from Mastra's
  `RequestContext`, never from model output.
- **Demo mode.** Without a model API key, the API uses a small offline responder that understands
  sentences like *"I take metformin 500 mg twice a day"*. The app, the tests and CI all work with
  no key and at no cost.
- **Fails safe.** If the model errors, the user gets a fallback message that points to 1177 and 112.

## Run it locally

Requirements: Node 22, Docker (or a local PostgreSQL 16).

```bash
# 1. Database
docker compose up -d db

# 2. API (http://localhost:3000)
cd apps/api
cp .env.example .env          # optionally add OPENAI_API_KEY for the full assistant
npm install
npm run dev

# 3. App
cd ../mobile
cp .env.example .env          # on a phone, use your computer's LAN IP
npm install
npx expo start                # press w for web, or scan the QR code with Expo Go
```

## Quality and CI

GitHub Actions (`.github/workflows/ci.yml`) runs on every pull request:

| Job | Checks |
|-----|--------|
| API | ESLint · `tsc` · unit tests (Vitest) · end-to-end tests against a real PostgreSQL service |
| Mobile | `expo lint` · `tsc` · web bundle export |
| Deploy | On merge to `main`: deploys the API to Fly.io in Stockholm (`arn`), once `FLY_API_TOKEN` is set |

Every test names the user need it verifies (`describe('N-05 safe escalation …')`), so you can
trace each need to the tests behind it. Eval cases for the assistant's behaviour are in
[`evals/cases`](evals/cases).

```bash
cd apps/api && npm run lint && npm run typecheck && npm test && npm run test:e2e
cd apps/mobile && npx expo lint && npm run typecheck
```

## Deploy

1. `cd apps/api && fly launch --no-deploy --copy-config` (region `arn`, Stockholm).
2. `fly postgres create --region arn` and `fly postgres attach <name>` (sets `DATABASE_URL`).
3. `fly secrets set OPENAI_API_KEY=… DB_SYNC=1` (switch to migrations before any real users).
4. Add `FLY_API_TOKEN` (`fly tokens create deploy`) as a GitHub Actions secret. Every merge to
   `main` then deploys automatically.
5. App: set `EXPO_PUBLIC_API_URL` to the Fly URL, then use `npx eas-cli@latest build` or
   `npx expo export --platform web` for a web build.

## Working with coding agents

This repository is set up for AI-assisted development. [`CLAUDE.md`](CLAUDE.md) gives coding
agents the ground rules (synthetic data, trace changes to user needs, never weaken the safety
layer). Project skills are in [`.claude/skills`](.claude/skills):

- `add-user-need`: add or change a need in `docs/user-needs.md`
- `write-test`: write tests tied to a need ID
- `write-eval-case`: add an eval case for the assistant's behaviour

## Research and design

- [Interview guide](docs/research/interview-guide.md)
- [Usability test plan: chat vs. visit-prep card](docs/research/usability-test-plan.md)
- [Conversation design](docs/conversation-design.md)

## Roadmap

- [ ] Eval harness: deterministic checks plus LLM-as-judge scoring of `evals/cases`, run in CI
      and blocking a merge when safety scores drop
- [ ] Traceability harness: generate a need → code → tests → evidence matrix on every deploy
- [ ] Real authentication (e.g. BankID through an identity provider) before any real data
- [ ] Database migrations instead of auto-sync

## Data protection

Synthetic data only. The API is designed to be hosted in the EU (Stockholm), keeps no names or
personal numbers, cascades deletes to all of a user's data, and never sends anything to a clinic
automatically. The language model receives the user's chat history and a short profile summary;
for production, use a provider with an EU data-processing agreement and zero data retention.

## License

MIT © Praveen Saki
