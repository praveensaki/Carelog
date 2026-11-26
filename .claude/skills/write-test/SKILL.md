---
name: write-test
description: Write or extend tests for a Carelog user need (N-xx). Use when adding a feature, fixing a bug, or when asked to "write tests for N-04".
---

# Write a test for a user need

1. Open `docs/user-needs.md` and find the need ID. If the behaviour doesn't fit an existing
   need, stop and ask the user (or use the `add-user-need` skill).
2. Choose the level:
   - **Pure logic** (safety rules, summary text, parsing): a unit test next to the file,
     `*.spec.ts`, run with `npm test` in `apps/api`.
   - **Service with collaborators**: a unit test with small hand-written fakes (see
     `chat.service.spec.ts`). Don't boot Nest.
   - **HTTP behaviour, database, ownership, GDPR**: add a case to `apps/api/test/api.e2e.spec.ts`.
3. Put the need ID first in the outer `describe`: `describe('N-04 visit preparation …', …)`.
   The traceability harness relies on this exact pattern: `N-` followed by two digits.
4. Use only synthetic data (made-up names, common textbook medications like metformin).
5. Test behaviour the user would notice, not implementation details. Include at least one
   negative case (what must *not* happen).
6. Run `npm run lint && npm run typecheck && npm test` (and `npm run test:e2e` if you touched
   e2e tests) and report the result.
