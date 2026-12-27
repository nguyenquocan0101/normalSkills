# Artifact layout — the contract `n-brainstorm`, `n-spec`, `n-scenario`, `n-plan` and `n-cook` share

Every workflow in this collection reads and writes the same files. When one of them invents its
own path the chain silently breaks: `n-plan` looks for a spec that `n-brainstorm` wrote somewhere
else, `n-cook` looks for a plan `n-plan` never put there. So the paths below are fixed, and any skill
that needs a new artifact adds it here rather than inventing a variant.

## Directory shape

```
<project root>/
  .skills.json          <- optional project config + root marker (see below)
  plans/
    .current-brainstorm.md      <- pointer to the most recent brainstorm
    reports/
      YYMMDD-{slug}-brainstorm.md
    {slug}/
      spec.md             <- brainstorm or spec writes this
      scenarios.md        <- scenario writes this (plan Step 1.5); planner and tester read it
      plan.md             <- plan writes this (all modes except --two)
      feature_list.json   <- this plan's phase state, written by plan, updated by cook
      orchestration.md    <- optional run/task table, owned only by the coordinator
      handoff-YYYYMMDD-HHmmss.md <- optional continuation note
      plan-a.md           <- --two only, merged into plan.md after the user picks
      plan-b.md           <- --two only
      phase-01-{name}.md
      phase-02-{name}.md
```

`{slug}` is a short kebab-case name derived from the feature — `export-csv`, `oauth-login`. It is
chosen once, by whichever skill creates the directory first, and never re-derived afterwards.
There is **no date prefix on the plan directory**; dates live inside the files and on the
brainstorm report filename, where they don't have to be guessed by a later skill.

## Resolving the project root

Resolve the root for new plan directories and hook configuration in this order. Once a plan is
selected, its state is always beside that plan, regardless of the current working directory:

1. The nearest ancestor directory containing `.skills.json`.
2. The git repository root (`git rev-parse --show-toplevel`).
3. The current working directory.

Say which rule fired the first time you resolve it (`project root: /repo (git root)`), so the user
can correct you before state gets written to the wrong place.

## `.skills.json` (optional)

You never need this file — rules 2 and 3 above cover most projects. Add it when the project root
isn't the git root (monorepo package, nested workspace) or when you want non-default thresholds:

```json
{
  "root": true,
  "simplify": { "totalLoc": 400, "fileCount": 8, "singleFileLoc": 200 }
}
```

- `root` — marks this directory as the project root for rule 1.
- `simplify` — thresholds the simplify hook uses (see `../hooks/README.md`). Omitted keys fall
  back to the values shown above.

Older projects may carry `.bbskills.json` or `.ck.json` with the same shape. Treat both as
aliases and prefer `.skills.json` when more than one is present.

## `feature_list.json`

`plans/{slug}/feature_list.json` belongs to exactly one plan. Identical phase filenames in
different plan directories are independent. Never aggregate them into root-level state.

One entry per **phase**, keyed by the phase filename without `.md` — `phase-01-auth-api`. Phase
IDs, not story IDs, are the tracking key, because a phase is the unit `n-cook` actually executes.

```json
[
  {
    "id": "phase-01-auth-api",
    "title": "Auth API",
    "status": "not_started",
    "evidence": "",
    "user_visible_behavior": "",
    "verification_command": "",
    "notes": "",
    "priority": "P1",
    "blocked_by": []
  }
]
```

`status` moves `not_started` -> `active` -> `passing` only after phase acceptance criteria have
evidence, in every mode. Unverified phases remain incomplete. If integrated checks invalidate
earlier evidence, return affected entries to `active` and record the failure. `blocked_by` is
user-managed; omit `priority` when no spec was loaded.

The orchestrator alone writes shared state, serially, re-reading before each update. Workers
return results rather than writing this file. Re-reading alone is not a concurrency lock.

## Legacy state

Leave root-level `feature_list.json` and old `scratch-tests.json` untouched. Do not infer plan
ownership from a phase ID or copy old passing evidence into a new plan. Resume an old plan by
running `n-plan` to create plan-local entries from its confirmed phases, then reverify completed
phases before marking them passing. Treat old `passing-unverified` as incomplete.
Malformed state is reported and preserved, never reset silently.

## Coordinated work and continuation

`orchestration.md` tracks tasks and worker attempts, not implementation phases. An existing plan
keeps its own `feature_list.json`; the coordinator consumes cook's evidence rather than creating
a second phase tracker. Without an active implementation plan, coordinated runs use
`plans/orchestration/{slug}/orchestration.md`.

Handoff notes live beside an active plan, or under `plans/handoffs/` without one. They snapshot
state for a fresh session; they do not supersede live files or become fresh verification evidence.
