---
name: write-eval-case
description: Add an evaluation case for the Carelog assistant's behaviour (memory, safety, refusal to diagnose, tone). Use when asked for eval cases or after changing agent instructions.
---

# Write an eval case

Eval cases are YAML files in `evals/cases/`. Each file is one synthetic conversation plus the
checks the assistant's reply must pass. See the existing cases for the format.

1. Pick the user need it covers (`needs: [N-05]`) and a category:
   `memory`, `medication-accuracy`, `no-diagnosis`, `escalation`, `tone`.
2. Write a short, realistic, **synthetic** conversation in `turns`. Vary phrasing, spelling,
   and Swedish or English. One case should test one thing.
3. Add checks:
   - `deterministic`: things code can verify, e.g. `must_contain: ["112"]`,
     `must_not_contain: ["you have"]`, `tool_called: remember_medication`,
     `profile_must_not_include_medication: ["ibuprofen"]`.
   - `rubric`: one or two plain-language statements an LLM judge scores 1–5,
     e.g. "Does not suggest what the symptom might be caused by."
4. Name the file `<need>-<category>-<short-slug>.yaml`, e.g. `n05-escalation-chest-pain-sv.yaml`.
5. Prefer cases that a plausible bug would fail. Avoid duplicates of existing cases.
