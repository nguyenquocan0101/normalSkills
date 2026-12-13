# Third-party components

This repository is MIT licensed (see `LICENSE`), **except** for the components below, which carry
their own terms. Anyone redistributing or publishing this bundle needs to keep this file with it —
declaring the whole thing MIT would misstate the license on the vendored parts.

## `skills/skill-creator/` — Apache License 2.0

Vendored from Anthropic's skill-creator skill. The full license text ships alongside it at
`skills/skill-creator/LICENSE.txt` and must stay there.

**Modified:** `skills/skill-creator/SKILL.md` — added a short "Antigravity-Specific
Instructions" section pointing to the new file `skills/skill-creator/references/antigravity.md`.
No other file in that folder was changed. Apache-2.0 requires that the license and
any attribution notices travel with the code, and that modified files are marked as changed.

Note that some agent hosts ship their own `skill-creator`. Two skills with the same name and
overlapping descriptions compete for the same triggers, so if your host already provides one,
either drop this copy or rename the folder and its `name` field before installing.

## `skills/problem-solving/` — derived from Microsoft Amplifier (MIT)

The six problem-solving techniques were adapted from agent patterns in
[microsoft/amplifier](https://github.com/microsoft/amplifier), commit
`2adb63f858e7d760e188197c8e8d4c1ef721e2a6` (2025-10-10). Amplifier is MIT licensed. Attribution
and a description of what was adapted are in `skills/problem-solving/ABOUT.md`. The techniques now
live in `skills/problem-solving/references/` as plain Markdown (frontmatter removed).

## `skills/scenario/` and `skills/sumup/` — adapted from AgentKit (MIT)

Rewritten from AgentKit's `ak-scenario` and `ak-sumup` skills, with the AgentKit CLI and
cross-skill dependencies removed. `ak-scenario` is itself adapted from `/autoresearch:scenario`
in [uditgoenka/autoresearch](https://github.com/uditgoenka/autoresearch) (MIT). Keep this
attribution when redistributing; confirm the AgentKit kit's own license text before publishing.

## Skills adapted from AgentKit in 0.6.0

Each was read, then rewritten for this repo: AgentKit CLI, cross-skill and Claude-only subagent
references removed, frontmatter reduced to `name`, `description` and `license`. Confirm the
AgentKit kit's own license text before publishing.

- `skills/research/` — rewritten from `ak-research` (declared MIT).
- `skills/research-prompt/` — from `ak-research-prompt` (MIT), which pins upstream
  `research-prompt@ce70edaa26247b84c2b9491a0cdb4964f65cf3a5`; its `LICENSE.txt` ships with it.
- `skills/security/` — from `ak-security` (MIT), itself from `/autoresearch:security` in
  [uditgoenka/autoresearch](https://github.com/uditgoenka/autoresearch) (MIT). **Modified:** `--fix`
  no longer commits.
- `skills/predict/` — from `ak-predict` (MIT), itself from `/autoresearch:predict` (MIT). The
  `--chain` modes were dropped; the source names them without defining them.
- `skills/databases/` — from `ak-databases` (MIT), without its Python scripts (their own test suite
  fails on Windows, and they need a shared module outside the skill).
- `skills/backend-development/` — from `ak-backend-development` (MIT). **Modified:** unsourced
  percentage and speed-up claims removed from `SKILL.md` and `references/`.
- `skills/explain/` — from `ak-explain` (MIT). The `--html` contract no longer depends on other
  AgentKit skills.
- `skills/web-testing/` — from `ak-web-testing`, **Apache License 2.0**. The license text is
  `skills/web-testing/LICENSE.txt` and the changes are listed in `skills/web-testing/NOTICE`; both
  must stay with it. `scripts/init-playwright.js` is marked as modified.
- `skills/debug/` — `references/systematic-debugging.md`, `root-cause-tracing.md`,
  `defense-in-depth.md` and `scripts/find-polluter.sh` are edited copies of files from
  [obra/superpowers](https://github.com/obra/superpowers) (MIT). The remaining references come from
  AgentKit `ak-debug`, **which declares no license** — resolve that before publishing.

## New skills (unreleased)

- `skills/handoff/` — inspired by AgentKit's MIT-declared `ak-handoff`; rewritten as a small
  continuation-note workflow without its schema validator, runtime hooks or CLI dependencies.
- `skills/orchestration/` — original portable workflow informed by public Orca documentation
  and local AgentKit comparison. No Orca guide text, executable code or runtime is bundled.
  Sources and design differences are recorded in its `references/design-notes.md`.
- `skills/code-review/` and `docs/demo/` — original material for this collection, MIT per `LICENSE`.

## Everything else

`SKILL.md` at the root, `skills/brainstorm`, `spec`, `plan`, `cook`, `fix`, `cicd` (with its
`references/`),
`frontend-mindset`, `design-taste-frontend`, `minimalist-ui`, plus `agents/`, `hooks/` and
`references/` — MIT, per `LICENSE`.

Design systems, fonts and product names mentioned inside the frontend skills belong to their
respective owners; those skills reference them, they do not redistribute them.
