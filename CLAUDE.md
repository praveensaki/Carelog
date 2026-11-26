# Carelog: instructions for coding agents

Carelog is a chat-first AI health companion: an Expo (React Native) app in `apps/mobile`, a
NestJS + PostgreSQL API with a Mastra agent in `apps/api`. Read `README.md` first.

## Ground rules

- **Synthetic data only.** Never add real names, personal numbers, diagnoses or medications
  from real people to code, tests, fixtures, docs or commit messages.
- **Every change traces to a user need.** User needs are listed in `docs/user-needs.md` as
  N-01, N-02, … Name the need in tests (`describe('N-04 …')`) and in the PR description. If a
  change doesn't fit any need, stop and ask before adding a new need.
- **Safety first.** Never weaken `apps/api/src/safety/red-flags.ts` or make escalation depend on
  the language model. Any change there needs new tests in `red-flags.spec.ts`.
- **The model never sees or chooses the user id.** Tools read it from the request context.
- **Nothing leaves the app without the user.** Visit summaries are drafts until the user shares them.

## Commands

| Where | Command | What |
|-------|---------|------|
| `apps/api` | `npm run lint && npm run typecheck && npm test` | Fast checks (no database) |
| `apps/api` | `npm run test:e2e` | Builds, then runs API tests against `DATABASE_URL` |
| `apps/api` | `npm run dev` | Runs the API on :3000 (demo mode without a model key) |
| `apps/mobile` | `npx expo lint && npm run typecheck` | Lint and typecheck |
| `apps/mobile` | `npx expo start` | Runs the app (press `w` for web) |

Run the fast checks for every app you touched before you say a task is done.

## Conventions

- API is native ESM: relative imports end in `.js`. Nest needs decorator metadata, so tests that
  boot Nest import the **compiled** app from `dist/` (see `test/api.e2e.spec.ts`).
- Mobile: Expo Router routes live in `apps/mobile/src/app`. Shared UI is in `src/components/ui.tsx`;
  colours, fonts and spacing come from `src/lib/theme.ts` only. Follow `apps/mobile/AGENTS.md` for
  Expo-specific rules (always `npx expo install`).
- Keep the conversation design (`docs/conversation-design.md`) and the agent instructions
  (`apps/api/src/agent/instructions.ts`) in sync.

## Skills

Project skills live in `.claude/skills/`: `add-user-need`, `write-test`, `write-eval-case`.
