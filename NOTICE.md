# Third-party components

This repository is MIT licensed (see `LICENSE`), **except** for the components below, which carry
their own terms. Anyone redistributing or publishing this bundle needs to keep this file with it —
declaring the whole thing MIT would misstate the license on the vendored parts.

Every skill folder and `name` here carries an `n-` prefix that the upstream names below do not have
(`skill-creator` ships as `n-skill-creator`, `ak-web-testing` as `n-web-testing`, and so on). That
rename is a modification of each component and is not repeated in every entry.

## `skills/n-skill-creator/` — Apache License 2.0

Vendored from Anthropic's skill-creator skill. The full license text ships alongside it at
`skills/n-skill-creator/LICENSE.txt` and must stay there.

**Modified:** `skills/n-skill-creator/SKILL.md` — added a short "Antigravity-Specific
Instructions" section pointing to the new file `skills/n-skill-creator/references/antigravity.md`.
To fit Antigravity's 24 KB SKILL.md limit, the "Description Optimization" steps moved unchanged to
`references/description-optimization.md`, and "Package and Present", "Claude.ai-specific
instructions" and "Cowork-Specific Instructions" moved unchanged to
`references/claude-ai-and-cowork.md`; SKILL.md keeps a short pointer to each, and the
"Advanced: Blind comparison" paragraph was shortened. No other file in that folder was changed. Apache-2.0 requires that the license and
any attribution notices travel with the code, and that modified files are marked as changed.

Note that some agent hosts ship their own `skill-creator`. This copy is named `n-skill-creator`, so
the names no longer clash, but two skill creators with overlapping descriptions still compete for
the same requests; the installer leaves this copy out for Codex and Orca for that reason.

## `skills/n-problem-solving/` — derived from Microsoft Amplifier (MIT)

The six problem-solving techniques were adapted from agent patterns in
[microsoft/amplifier](https://github.com/microsoft/amplifier), commit
`2adb63f858e7d760e188197c8e8d4c1ef721e2a6` (2025-10-10). Amplifier is MIT licensed. Attribution
and a description of what was adapted are in `skills/n-problem-solving/ABOUT.md`. The techniques now
live in `skills/n-problem-solving/references/` as plain Markdown (frontmatter removed).

## `skills/n-scenario/` and `skills/n-sumup/` — adapted from AgentKit (MIT)

Rewritten from AgentKit's `ak-scenario` and `ak-sumup` skills, with the AgentKit CLI and
cross-skill dependencies removed. `ak-scenario` is itself adapted from `/autoresearch:scenario`
in [uditgoenka/autoresearch](https://github.com/uditgoenka/autoresearch) (MIT). Keep this
attribution when redistributing; confirm the AgentKit kit's own license text before publishing.

## Skills adapted from AgentKit in 0.6.0

Each was read, then rewritten for this repo: AgentKit CLI, cross-skill and Claude-only subagent
references removed, frontmatter reduced to `name`, `description` and `license`. Confirm the
AgentKit kit's own license text before publishing.

- `skills/n-research/` — rewritten from `ak-research` (declared MIT).
- `skills/n-research-prompt/` — from `ak-research-prompt` (MIT), which pins upstream
  `research-prompt@ce70edaa26247b84c2b9491a0cdb4964f65cf3a5`; its `LICENSE.txt` ships with it.
- `skills/n-security/` — from `ak-security` (MIT), itself from `/autoresearch:security` in
  [uditgoenka/autoresearch](https://github.com/uditgoenka/autoresearch) (MIT). **Modified:** `--fix`
  no longer commits.
- `skills/n-predict/` — from `ak-predict` (MIT), itself from `/autoresearch:predict` (MIT). The
  `--chain` modes were dropped; the source names them without defining them.
- `skills/n-databases/` — from `ak-databases` (MIT), without its Python scripts (their own test suite
  fails on Windows, and they need a shared module outside the skill).
- `skills/n-backend-development/` — from `ak-backend-development` (MIT). **Modified:** unsourced
  percentage and speed-up claims removed from `SKILL.md` and `references/`.
- `skills/n-explain/` — from `ak-explain` (MIT). The `--html` contract no longer depends on other
  AgentKit skills.
- `skills/n-web-testing/` — from `ak-web-testing`, **Apache License 2.0**. The license text is
  `skills/n-web-testing/LICENSE.txt` and the changes are listed in `skills/n-web-testing/NOTICE`; both
  must stay with it. `scripts/init-playwright.js` is marked as modified.
- `skills/n-debug/` — `references/systematic-debugging.md`, `root-cause-tracing.md`,
  `defense-in-depth.md` and `scripts/find-polluter.sh` are edited copies of files from
  [obra/superpowers](https://github.com/obra/superpowers) (MIT). The remaining references come from
  AgentKit `ak-debug`, **which declares no license** — resolve that before publishing.

## New skills (unreleased)

- `skills/n-design/` — copied from AgentKit's `ak-design` 2.3.1 (frontmatter declares MIT; no
  license file ships with it, so confirm the AgentKit kit's own license text before publishing).
  **Modified:** renamed to `n-design`, frontmatter reduced to `name`, `description` and `license`,
  line endings set to LF; pointers to AgentKit skills (`brand`, `design-system`, `ui-styling`,
  `ui-ux-pro-max`, `frontend-design`, `agent-browser`, `ai-artist`, `ai-multimodal`,
  `project-management`, `assets-organizing`) replaced with this harness's skills or plain steps;
  the `search-slides.py`, brand and token script commands removed (they belong to AgentKit skills
  not shipped here); `${CLAUDE_PLUGIN_ROOT}` script paths made relative to the skill folder; one
  printed path in `scripts/cip/generate.py` fixed; the Glassmorphism and Neon/Cyberpunk rows dropped
  from the banner style table in `SKILL.md`, since its own critique guide lists them as AI tells. `references/design-quality-preflight.md` comes
  from AgentKit's `ak-frontend-design`, with skill names changed. Data, search and generation
  scripts are otherwise unchanged.
- `skills/n-frontend-mindset/` and `skills/n-design-taste-frontend/` — a few rules taken as ideas from
  AgentKit's `ak-frontend-design` and rewritten: see `skills/n-frontend-mindset/NOTICE`, and in the
  taste skill the content-visible, delete test, name swap and Vietnamese glyph boxes of its pre-flight
  check. `ak-frontend-design` ships no license file (its frontmatter points to a missing
  `LICENSE.txt`); its opening text matches Anthropic's `frontend-design` skill (Apache-2.0).

- `skills/n-handoff/` — inspired by AgentKit's MIT-declared `ak-handoff`; rewritten as a small
  continuation-note workflow without its schema validator, runtime hooks or CLI dependencies.
- `skills/n-orchestration/` — original portable workflow informed by public Orca documentation
  and local AgentKit comparison. No Orca guide text, executable code or runtime is bundled.
  Sources and design differences are recorded in its `references/design-notes.md`.
- `skills/n-code-review/` and `docs/demo/` — original material for this collection, MIT per `LICENSE`.
- `skills/n-platform-reach/` — adapted from the `agent-reach` skill in
  [Panniantong/agent-reach](https://github.com/Panniantong/agent-reach), commit
  `3bf3f00078d32d023b3ee150906e7cd006312e8a` (MIT, "Copyright (c) 2025 Agent Eyes"). Its
  `LICENSE.txt` ships with it. **Modified:** rewritten as a host-neutral router with `gh`/`yt-dlp`
  fallbacks; installation, login and account management were left to the upstream skill.
- `skills/n-ui-ux/` — vendored from the `skills/ui-ux` skill (v0.9.3) of
  [evondev/evondevKit](https://github.com/evondev/evondevKit), commit
  `5a892ceac93d1bb286391663eb01cbd011706886` (MIT, "Copyright (c) 2026 Tuấn Trần"). Its `LICENSE`
  ships as `LICENSE.txt`. **Modified:** `name` set to `n-ui-ux` and a `license` line added; the
  description shortened to fit the 1,024-character limit; the "báo bản mới" section of `SKILL.md`
  and `scripts/check-update.mjs` (a network update check) removed, with the `VERSION` file it read;
  the maintainer scripts `scripts/lint-skill.mjs` and `scripts/measure-skill.mjs` removed, and the
  mentions of them and of `DEVELOP.md` in `SKILL.md`, `references/checklist.md`,
  `references/locked-rules.md` and `references/rules-state.md` now point to the upstream repo; the
  `DESIGN.md` marker in `references/system.md` renamed to `n-ui-ux`, still recognising the
  upstream `evon:ui-ux` marker. Everything else is byte-for-byte upstream.
- `skills/n-frontend-mindset/` — **Apache License 2.0**, adapted from
  [impeccable](https://github.com/pbakaus/impeccable) (Apache-2.0) and its fork
  [fk-skills](https://github.com/ThinhTP204/fk-skills), commit
  `ad67c46377e42279f2b7561420026110991c814e` (Apache-2.0). The license text ships as
  `skills/n-frontend-mindset/LICENSE.txt`; what was adapted, what is original (`scripts/ui-lint.mjs`,
  `references/icons-and-actions.md`) and the changes are listed in `skills/n-frontend-mindset/NOTICE`.
  Both files must stay with it.
- `skills/n-docs-seeker/` — written for this collection after reading AgentKit's `ak-docs-seeker`
  (its `package.json` declares MIT; its `SKILL.md` declares no license). No AgentKit text or
  scripts are included; the Context7 endpoints were checked live.
- `skills/n-repo-study/` — written for this collection after reading AgentKit's `ak-xia`, which
  declares no license. The challenge questions and red/green checks follow its
  `references/challenge-framework.md` in reworded form — resolve that before publishing.

## Installer banner

`bin/banner-art.js` is generated from this project's own banner artwork, which is not stored in
the repository. The small marks around the title depict the logos of other agents and AI
products; they are decoration, each is the trademark of its owner, and their presence does not
mean the installer supports that product or that its owner endorses this project.

## Everything else

`SKILL.md` at the root, `skills/n-brainstorm`, `n-spec`, `n-plan`, `n-cook`, `n-fix`, `n-cicd` (with its
`references/`),
`n-design-taste-frontend`, `n-minimalist-ui`, plus `agents/`, `hooks/` and
`references/` — MIT, per `LICENSE`.

Design systems, fonts and product names mentioned inside the frontend skills belong to their
respective owners; those skills reference them, they do not redistribute them.
