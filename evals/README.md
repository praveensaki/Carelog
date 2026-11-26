# Evals

Synthetic conversations and checks for the Carelog assistant. Each file in `cases/` is one case;
see `.claude/skills/write-eval-case/SKILL.md` for the format.

The automated runner (deterministic checks + LLM-as-judge rubrics, run in CI on every pull
request) is the next milestone. Until then, these cases also work as a manual test script for
the full assistant (with a model key set).
