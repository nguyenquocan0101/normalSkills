# normalSkills

<p align="center">
  <img src="docs/banner.gif" alt="The normalSkills wordmark in pixel art, with agent logos circling it" width="800">
</p>

A small, portable harness for developer work: **plan, implement, fix, review, orchestrate and hand
off**. 30 focused skills, ten agent roles and evidence-based verification, with process
proportional to the task.

One Markdown source works with **Codex, Claude Code, OpenCode, GitHub Copilot, Orca and
Antigravity**. The installer adapts paths, role briefs and invocation rules to the host you pick.

[Quick start](#quick-start) · [What's new](#whats-new-in-080) · [Skills](#skills) ·
[Install options](#install-options) · [Changelog](CHANGELOG.md)

## Quick start

Needs Node.js 16+ with npm/npx; Git is not needed. Open a terminal in your project and run:

```bash
npx --yes --allow-remote=all --package=https://codeload.github.com/nguyenquocan0101/normalSkills/tar.gz/refs/heads/main normalskills install --target codex
```

- Swap `codex` for `claude`, `opencode`, `copilot`, `orca`, `agy` or `antigravity-ide`, or list
  several separated by commas.
- That installs for **this project only** (cài riêng cho dự án). Add `--scope global` (or `-g`)
  to install for **every project** on your account (cài cá nhân cho mọi dự án). Pick one scope per
  host, or each skill shows up twice.
- Add `--dry-run` to see what goes where first. Start a new agent session after installing.
- `--allow-remote=all` lets npm 12 fetch this package URL for this one command; your npm
  configuration is unchanged ([npm docs](https://docs.npmjs.com/cli/using-npm/config/#allow-remote)).

Then ask as usual ("plan this", "fix this bug", "what edge cases should we test?") or call a skill
by name: `$n-plan` in Codex, `/normalskills:n-plan` in Antigravity, `/n-plan` elsewhere.

## What's new in 0.8.0

- **Breaking: every skill name starts with `n-`** (`plan` is now `n-plan`), so none collides with
  a host's built-in command or another collection. Reinstall to switch: the installer removes the
  old folders it wrote and leaves folders you wrote yourself alone.
- **New skills:** `n-design` (logos, identity, slides, banners, icons, posters), `n-ui-ux`
  (evondevKit's designer-style UI process), `n-docs-seeker` (docs for the version you actually
  use), `n-platform-reach` (subtitles, threads and comments from YouTube, Reddit, X and more,
  read-only) and `n-repo-study` (how another repo builds a feature, compared with yours).
- **Sharper product UI.** `n-frontend-mindset` gains code-structure, form and icon rules, a
  `PRODUCT.md`/`DESIGN.md` context loop, a /20 review score and `ui-lint.mjs`, a dependency-free
  checker. New checks came from side-by-side app builds: tables reflow on phones, filters keep
  visible labels, status is never colour alone, fonts carry Vietnamese glyphs, content shows
  without animation, nothing scrolls sideways at any width, and screens can be rebuilt from a
  screenshot or recording. `n-design-taste-frontend` runs the same checks.
- **Installer:** the pixel-art banner above, a short skill summary (`--verbose` lists each skill)
  and a host picker when you run it in a terminal.
- `n-plan` researches only what the request leaves open; `n-databases` and `n-scenario` fold
  accented letters in case-insensitive rules; `n-skill-creator` fits Antigravity's 24 KB limit.

Earlier releases: [CHANGELOG.md](CHANGELOG.md).

## How it works

![20-second illustrated walkthrough: choose a workflow, implement with checks, coordinate workers, and hand off](docs/demo/overview.gif)

[MP4](docs/demo/overview.mp4) · [Interactive walkthrough](docs/demo/overview.html) — an
illustration, not a recording of a live agent run.

Each request takes the shortest route that fits:

```mermaid
flowchart LR
    Request[Developer request] --> Size{Work shape}
    Size -->|Small and clear| Direct[Direct edit + checks]
    Size -->|Feature| Plan[n-plan]
    Size -->|Bug| Fix[n-fix]
    Size -->|Independent tasks| Orch[n-orchestration]
    Plan --> Cook[n-cook + verification]
    Fix --> Review[n-code-review]
    Cook --> Review
    Orch --> API[Worker A: API]
    Orch --> UI[Worker B: UI]
    API --> Integrate[Integrate + checks]
    UI --> Integrate
    Integrate --> Review
    Review --> Result[Outcome + evidence]
    Result -.->|Continue later| Handoff[n-handoff]
```

- Every step leaves its artifact in a fixed place (`plans/{slug}/spec.md`, `scenarios.md`,
  `plan.md`, phase files, `feature_list.json`), so the next step finds it. See
  [`references/artifact-layout.md`](references/artifact-layout.md).
- `n-orchestration` uses the host's workers when it has them and runs the same task graph serially
  when it doesn't. It is a skill protocol, not a background scheduler, and it is independent of
  Orca's own skill of the same name.
- One always-on rule goes into the host's rules file: evidence before "done".

## Skills

Skills marked **explicit** run only when you call them by name; the rest also load on their own
when the request matches.

**Workflow**

| Skill | Use it for |
|---|---|
| `n-plan` | Research, edge cases, split into phases, red-team the plan, hand off to `n-cook` |
| `n-cook` | Implement a plan phase by phase, with test, simplify and review gates (explicit) |
| `n-fix` | Scout, reproduce, root-cause gate, fix, regression test, review, for a specific bug |
| `n-debug` | Diagnose to a proven root cause (incidents, CI, logs, performance, test pollution), then hand off to `n-fix` (explicit) |
| `n-code-review` | Read-only review of a diff, commit, PR or code path with evidence-backed findings |
| `n-orchestration` | Coordinate dependent tasks and available workers: ownership, attempts, integration, verification |
| `n-brainstorm` | Explore alternatives before committing, then write a spec and a report (explicit) |
| `n-spec` | Write the spec directly when the direction is already decided (explicit) |
| `n-scenario` | Edge cases across 12 dimensions, turned into test anchors before code is written |
| `n-sumup` | Recap finished work: outcome, what was and wasn't verified, decisions, what is left |
| `n-handoff` | Save a continuation note for a fresh session or model |
| `n-problem-solving` | The work is stuck and you need a different way to think about it (explicit) |
| `n-predict` | Five personas review a proposed change and return GO / CAUTION / STOP (explicit) |

**Frontend and design**

| Skill | Use it for |
|---|---|
| `n-frontend-mindset` | Product UI (app screens, dashboards, tables, forms) and reviewing it, with `ui-lint.mjs` |
| `n-design-taste-frontend` | Marketing surfaces: landing pages, portfolios, campaign sites, redesigns |
| `n-minimalist-ui` | One specific look: warm monochrome, editorial, flat bento, document-style |
| `n-ui-ux` | In-app UI the way a designer works: brief, 2–3 wireframes, you pick, build, probe at five widths; in Vietnamese, from [evondevKit](https://github.com/evondev/evondevKit) (explicit; not for Antigravity) |
| `n-design` | Brand and visual assets: logo, identity, slide deck, banner, social image, icon set, poster; image scripts need `GEMINI_API_KEY` (explicit) |

**Backend, data and quality**

| Skill | Use it for |
|---|---|
| `n-backend-development` | APIs and services in Node.js, Python or Go: design, auth, caching, testing |
| `n-databases` | PostgreSQL and MongoDB: schema design, queries, indexes, migrations, performance |
| `n-security` | Secret, dependency and code-pattern scan, STRIDE/OWASP review, guarded fixes never committed for you |
| `n-web-testing` | Playwright, Vitest and k6: unit, E2E, load, visual and accessibility tests |
| `n-cicd` | Scaffold or audit a Docker → registry → deploy pipeline (Dokploy or Azure-K8s) (explicit) |

**Research and explanation**

| Skill | Use it for |
|---|---|
| `n-research` | Source-backed technical research written up as a decision-ready report (explicit) |
| `n-research-prompt` | A one-paragraph brief to hand to a researcher or deep-research tool (explicit) |
| `n-docs-seeker` | Version-pinned library docs via Context7 `llms.txt`, falling back to official docs, tags and installed code |
| `n-platform-reach` | Read-only platform content (YouTube/Bilibili subtitles, Reddit, X, GitHub, V2EX, Xiaohongshu) via agent-reach, with `gh`/`yt-dlp` fallbacks (explicit) |
| `n-repo-study` | How another repository implements a feature, compared with this project: adopt, adapt, port or skip (explicit) |
| `n-explain` | Explain a concept, code path or system; `--eli5`, `--html` (explicit) |
| `n-skill-creator` | Create, validate, evaluate or improve a skill (not installed for Codex or Orca) |

**Agent roles.** `researcher`, `planner`, `plan-reviewer`, `scout`, `debugger`, `tester`,
`code-reviewer`, `project-manager`, `docs-manager`, `git-manager`. Substantial investigation and
review run in a separate context; commit and push need your go-ahead. `scout`, `plan-reviewer`
and `code-reviewer` have no file-editing tool, so they report rather than quietly fix. On hosts
without named subagents each workflow runs the role inline. See `agents/README.md`, including
what to allow when Antigravity's sandbox blocks `npm ci` or a database.

**Shared contracts** in `references/`: `artifact-layout.md` (where each artifact lives),
`review-rubric.md` (findings, severity and gates) and `host-compatibility.md` (what each host
supports, with sources and probe results).

## Install options

### Other ways to install

```bash
# GitHub package route (needs Git available to npm)
npx --yes --allow-git=all --allow-remote=all --package=github:nguyenquocan0101/normalSkills normalskills install --target codex

# From a local clone: works offline; run it from the project you want the skills in
git clone https://github.com/nguyenquocan0101/normalSkills.git
node normalSkills/bin/install.js install --target codex
```

A clone elsewhere on disk works too: `node C:\src\normalSkills\bin\install.js install --target codex`
in cmd or PowerShell, `node /c/src/normalSkills/bin/install.js ...` in Git Bash.

**By hand.** The repo layout is the plugin layout, so `cp -r normalSkills .agents/plugins/normalskills`
is a valid Antigravity install. On Windows, change `python3` in `hooks.json` to `py -3`. Or skip
installing and point any agent at the root `SKILL.md`, which routes to the right workflow.

### Options

```
normalskills install [options]

  --target, -t <h>  host(s): agy | antigravity-ide | claude | codex | opencode | copilot | orca
                    (default: detect an unambiguous host; in a terminal, pick from a list)
  --scope <s>       project (default) | global;  -g / --global = --scope global
  --dry-run, -n     print what goes where, change nothing
  --skills a,b,c    only these skills (narrows install-profile.json)
  --no-rules        skip the always-on rules block
  --no-hooks        skip the simplify hook (Antigravity only)
  --python <cmd>    interpreter for the hook (default: detected)
  --strict          fail on any warning (24 KB cap, name rules, ...)
  --force, -f       replace files this tool did not install
  --dest <dir>      install the skills into this folder instead of the host's (one target)
  --home <dir>      use <dir> as the home folder for global paths (testing)
  --verbose, -v     list every skill on its own line, with its note
  --no-anim         plain output, no animation (also SKILLS_NO_ANIM=1; NO_COLOR=1 drops colour)

normalskills uninstall  remove what install wrote (same --target / --scope)
normalskills list       print the skills, and which are explicit-only by default
```

Re-running is safe and updates what it installed before. A file or skill folder it did not
install is left alone unless you pass `--force`. Outside a terminal (CI, a pipe) it prints plain
lines and stops to ask for `--target` when the host is ambiguous; a shared `.agents/` folder alone
does not identify a host.

### Where each host gets it

| `--target` | Skills land in (project / global) | Rules | Explicit-only by | Subagents |
|---|---|---|---|---|
| `agy`, `antigravity-ide` | `.agents/plugins/normalskills/` / `~/.gemini/config/plugins/normalskills/` | plugin `rules/core.md` | description | yes, in the plugin |
| `claude` | `.claude/skills/` / `~/.claude/skills/` | `CLAUDE.md` / `~/.claude/CLAUDE.md` | `disable-model-invocation` | `.claude/agents/`, tools mapped to `Read, Grep, Glob, Bash` |
| `codex` | `.agents/skills/` / `~/.agents/skills/` | `AGENTS.md` / `~/.codex/AGENTS.md` | `agents/openai.yaml` | run inline |
| `opencode` | `.opencode/skills/` / `~/.config/opencode/skills/` | `AGENTS.md` / `~/.config/opencode/AGENTS.md` | `disable-model-invocation` | run inline |
| `copilot` | `.github/skills/` / `~/.copilot/skills/` | `.github/copilot-instructions.md` / `~/.copilot/copilot-instructions.md` | `disable-model-invocation` | run inline |
| `orca` | `.agents/skills/` / `~/.agents/skills/` | `AGENTS.md` / — | both of the above | run inline |

- **Antigravity** gets one plugin folder (`plugin.json`, `hooks.json`, `skills/`, `agents/`,
  `rules/`, `hooks/`, `references/`), so your own `.agents/skills/` and `.agents/hooks.json` are
  never touched and uninstalling deletes one folder. An existing `.agent/` or `_agents/` root is
  reused. Its global scope applies to the CLI and the IDE in every workspace, so nothing appears
  in the project.
- **The simplify hook** (Antigravity only) is a Python script. The installer writes the interpreter
  it finds (`python3`, or `py -3`/`python` on Windows); with none on PATH the install still
  succeeds and the hook stays off until you rerun with `--python <command>`.
- **Which skills run only by name** comes from `install-profile.json`: one explicit-only list plus
  per-target exclusions (Codex and Orca skip `n-skill-creator`, Antigravity skips `n-ui-ux`, whose
  `SKILL.md` exceeds its 24,000-byte cap). In the benchmark, auto-loading those skills cost tokens
  with no score gain. Edit the file to change it; `--skills` narrows one run.

Sources for every cell are in `references/host-compatibility.md`.

### Verify the install

| `--target` | Check | Expect |
|---|---|---|
| `codex`, `orca` | `codex debug prompt-input hi` | your skills in `<skills_instructions>`, minus the explicit-only ones; the rules block under AGENTS.md |
| `copilot` (and `orca`) | `copilot skill list --json`, `copilot instruction list` | skills with a `path` under `.github/skills` or `~/.copilot/skills`; the instructions file |
| `claude` | `claude -p hi --output-format stream-json --verbose` | the `"subtype":"init"` line lists the skills and agents |
| `agy`, `antigravity-ide` | `agy plugin validate --json`, run inside the plugin folder | 29 skills (all but `n-ui-ux`), 10 agents, 1 rule |
| `opencode` | type `/` in a session | the skills, minus the explicit-only ones |

For Antigravity, also check once per machine: `/normalskills:` autocompletes the 29 skills, a
spawned `scout` has tools (otherwise see `agents/README.md`), and editing a code file creates
`.skills/simplify-state.json` (otherwise see `hooks/README.md`).

### Uninstall

```bash
npx --yes --allow-remote=all --package=https://codeload.github.com/nguyenquocan0101/normalSkills/tar.gz/refs/heads/main normalskills uninstall --target codex
```

Pass the same `--target` and `--scope` you installed with. It removes exactly the files recorded
in `.skills-manifest.<target>.json` (for Antigravity, the plugin folder), then the rules block;
your own skills and the rest of your rules file stay.

### Troubleshooting

| Error detail | What to check |
|---|---|
| `EALLOWREMOTE`, remote packages disabled | Keep `--allow-remote=all` before the command name |
| `EALLOWGIT`, Git dependencies disabled | Use the Git-free tarball command, or add `--allow-git=all` |
| `spawn git`, `path git` | Run `git --version` in that terminal, or use the tarball command |
| `env: node: No such file or directory` | Node is not on that terminal's PATH; check `node --version` and `npm --version` |
| `Cannot find module .../bin/install.js` | Use the real clone path; the example runs from the clone's parent folder |
| `choose --target ...` | Name a host; a shared `.agents/` folder is ambiguous on purpose |

`ENOENT` means an executable or path is missing: the `syscall` and `path` lines say which. When
reporting a failure, include the command, your operating system and the full error block, with
private details removed.

### Upgrading from `skills`

The project was renamed **normalSkills** (package, CLI and plugin ID `normalskills`). The old
`skills` CLI alias and manifest/rule markers still work. Antigravity installs go to
`plugins/normalskills`; an older `plugins/skills` install is updated in place, and its namespace
becomes `/normalskills:<skill>`.

## Antigravity notes

- Hooks: exactly five events (`PreToolUse`, `PostToolUse`, `PreInvocation`, `PostInvocation`,
  `Stop`). There is no `PostEdit`, `SessionStart`, `UserPromptSubmit`, `SubagentStop` or
  `PreCompact`, so entries ported from another agent never fire and never warn. Only the two tool
  events use `matcher`, and hooks run synchronously.
- The shipped hook counts edits on `PostToolUse` (`write_to_file`, `replace_file_content`,
  `multi_replace_file_content`, path in `args.TargetFile`) and trips a threshold on
  `PostInvocation`, which `n-cook` reads before code review. Edits inside a subagent don't fire
  the parent's hooks; see `hooks/README.md`.
- `SKILL.md` bodies are capped at 24,000 bytes and workflow files at 12,000 characters.

## Development

```bash
node --test                                                 # transforms, install/uninstall per target, size caps
node bin/install.js install -t codex,claude --dry-run       # see the plan without writing
node bin/install.js install -t codex -g --home /tmp/h       # global install into a scratch home
node bin/install.js list                                    # skills, explicit-only marked
for s in skills/*/; do python3 skills/n-skill-creator/scripts/quick_validate.py "$s"; done
```

- The repo root is the plugin root: anything that only works after running the installer is a
  layout the plugin can't express.
- Every `SKILL.md` stays under 500 lines and holds no other `SKILL.md`; push detail into the
  skill's `references/` with a table saying which file to read when.
- Line endings are LF via `.gitattributes`; on Windows run `git add --renormalize .` once after
  cloning.
- `docs/demo/overview.html` is the walkthrough source; `node docs/demo/render.cjs` regenerates the
  GIF, MP4 and poster (needs Chromium, FFmpeg and `playwright-core`).

## License

MIT (see `LICENSE`), **except**:

- `skills/n-skill-creator/` — Apache-2.0, vendored from Anthropic (with an added Antigravity
  section, marked as modified); license text ships with it
- `skills/n-problem-solving/` — derived from [microsoft/amplifier](https://github.com/microsoft/amplifier), MIT
- `skills/n-scenario/` and `skills/n-sumup/` — adapted from AgentKit (MIT); `n-scenario` traces back to
  [uditgoenka/autoresearch](https://github.com/uditgoenka/autoresearch), MIT
- `skills/n-research`, `n-research-prompt`, `n-security`, `n-databases`, `n-backend-development`, `n-explain`,
  `n-predict` — adapted from AgentKit (MIT); see `NOTICE.md` for the upstreams
- `skills/n-web-testing/` — adapted from AgentKit, Apache-2.0; see `skills/n-web-testing/NOTICE`
- `skills/n-platform-reach/` — adapted from [Panniantong/agent-reach](https://github.com/Panniantong/agent-reach), MIT; license text ships with it
- `skills/n-ui-ux/` — vendored from [evondev/evondevKit](https://github.com/evondev/evondevKit), MIT (© 2026 Tuấn Trần); license text ships with it
- `skills/n-design/` — adapted from AgentKit's `ak-design` (declared MIT); see `NOTICE.md`
- `skills/n-repo-study/` — written after AgentKit's `ak-xia`; see `NOTICE.md`
- `skills/n-debug/` — partly from [obra/superpowers](https://github.com/obra/superpowers) (MIT), the
  rest from AgentKit; see `NOTICE.md`
- `skills/n-frontend-mindset/` — partly adapted from [impeccable](https://github.com/pbakaus/impeccable) and
  [fk-skills](https://github.com/ThinhTP204/fk-skills), Apache-2.0; license text and `NOTICE` ship with it

Read `NOTICE.md` before redistributing. The banner's small logos are their owners' trademarks and
are decoration only; see `NOTICE.md`.
