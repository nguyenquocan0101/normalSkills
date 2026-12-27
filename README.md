# normalSkills

A small, portable harness for developer work: **plan, implement, fix, review, orchestrate and hand off**.
30 focused skills, reusable agent roles and evidence-based verification — with process proportional
to the task.

Use it with **Codex, Claude Code, OpenCode, GitHub Copilot, Orca or Antigravity**. The workflows
are Markdown-first; the installer adapts discovery paths, role briefs and invocation policy to
whichever host you choose. Antigravity's plugin and simplify hook are optional integrations.

## See the workflow

![20-second illustrated walkthrough: choose a workflow, implement with checks, coordinate workers, and hand off](docs/demo/overview.gif)

[Watch / download MP4](docs/demo/overview.mp4) · [Interactive walkthrough](docs/demo/overview.html) ·
[Choose a skill](#the-workflows) · [Host support](#host-support)

*Illustrative walkthrough, not a recording of a live agent run. The same 20-second sequence is
available as GIF, MP4 and a local HTML preview with pause/play.*

## Quick start

The commands below work without Git (including on macOS); Node.js and npm/npx are required.
Replace `codex` with your host: `claude`, `opencode`, `copilot`, `orca`, `agy` or `antigravity-ide`.

`--allow-remote=all` explicitly permits the package URL for this command. npm 12 blocks remote
URL packages by default; the flag does not change your global npm configuration. See
[npm's allow-remote documentation](https://docs.npmjs.com/cli/using-npm/config/#allow-remote).

### This project only — cài riêng cho dự án

Open a terminal **inside the project directory**, then run:

```bash
npx --yes --allow-remote=all --package=https://codeload.github.com/nguyenquocan0101/normalSkills/tar.gz/refs/heads/main normalskills install --target codex --scope project
```

This installs into the selected host's configuration in that project. Other projects are unaffected.

### Personal account, all projects — cài cá nhân cho mọi dự án

```bash
npx --yes --allow-remote=all --package=https://codeload.github.com/nguyenquocan0101/normalSkills/tar.gz/refs/heads/main normalskills install --target codex --scope global
```

This installs into your user profile for the selected host. Run it from any directory; it does
not write skills into the current project. Choose one scope per host to avoid duplicate skills.
Start a new agent session after installing.

### GitHub package route (Git required)

```bash
npx --yes --allow-git=all --allow-remote=all --package=github:nguyenquocan0101/normalSkills normalskills install --target codex --scope project
npx --yes --allow-git=all --allow-remote=all --package=github:nguyenquocan0101/normalSkills normalskills install --target claude,opencode,copilot   # this project
npx --yes --allow-git=all --allow-remote=all --package=github:nguyenquocan0101/normalSkills normalskills install --target orca --dry-run           # print what goes where
```


---

## What's new in 0.8.0

- **Every skill name starts with `n-`** — `/n-brainstorm`, `$n-plan`, `/normalskills:n-fix` — so
  none collides with a host's built-in command or another collection's skill. Reinstalling over an
  older install removes the unprefixed folders this tool wrote (only those listed in its manifest,
  or a 0.5 plugin folder); a folder of the same name that you wrote yourself is left alone.
- **`n-ui-ux`** — evondevKit's `ui-ux` skill (commit `5a892ce`), vendored with its references,
  `audit.sh` and `probe.mjs`, without its update check. Explicit-only; it sits beside the three
  frontend skills rather than replacing them.
- **`n-design`** — AgentKit's `ak-design` skill (2.3.1), copied whole with its style data, search
  and Gemini scripts, and pointed at this harness's skills instead of AgentKit's: logos, corporate
  identity mockups, HTML slide decks, banners, social images, SVG icons and posters. Explicit-only;
  the image scripts need `GEMINI_API_KEY` and `pip install google-genai pillow`.

### Research skills

- **`n-docs-seeker`** — answers from the docs of the version the project actually uses: pin the
  version, resolve the Context7 library ID, fetch topic-scoped `llms.txt`, fall back to official
  `llms.txt`, the tagged repository, the changelog and the installed package.
- **`n-platform-reach`** — reads what generic fetch misses (subtitles, threads, comments, Chinese
  platforms) through [agent-reach](https://github.com/Panniantong/agent-reach) when installed, with
  `gh` and `yt-dlp` fallbacks. Read-only; never logs in or asks for credentials.
- **`n-repo-study`** — studies a feature in another repository and compares it with this one;
  porting goes to `n-plan`.
- **`n-research`** now points to these three (with inline fallbacks, since two are explicit-only)
  and runs one gap round before it writes the report.

## What's new in 0.7.0 — normalSkills

- **`n-orchestration`** — a portable coordinator built for this collection, inspired by Orca's
  task/attempt separation. Reuses existing skills; native workers when available, serial fallback
  otherwise. [Research and design decisions](skills/n-orchestration/references/design-notes.md).
- **`n-code-review`** — review directly without invoking an implementation pipeline.
- **`n-handoff`** — compact continuation notes with workspace state, decisions and verification.
- **Visual guide** — Mermaid workflow map plus a reproducible 20-second GIF/MP4 walkthrough.

## Workflow simplification in 0.7.0

- Phase state lives at `plans/{slug}/feature_list.json`, beside its plan. Root-level legacy state
  stays untouched; recreate plan-local state and reverify completed phases before resuming it.
- Fast planning no longer selects fast implementation. `cook --fast` still runs meaningful checks
  and self-review; high-risk plans default to hard verification.
- Cook continues authorized phases without routine confirmation. Useful tests stay with changes;
  there is no keep/discard prompt or scratch-test ledger.
- Reviews use evidence-backed findings and severity gates instead of numeric scores, checking
  requirements before quality. Management roles are optional; commit/push require authorization.

## What's new in 0.6.0

- **`install --target <host> --scope project|global`** for `agy`, `antigravity-ide`, `claude`,
  `codex`, `opencode`, `copilot` and `orca`. Each path comes from the host's docs and was checked
  against the installed CLI where one can list skills without calling a model — see
  `references/host-compatibility.md`.
- **One source, rewritten per host at install time.** Where a host has no named subagents, "spawn
  `tester`" becomes "run the `tester` role inline" and the role definitions ship as briefs.
  Process skills become explicit-invocation only through each host's own switch. The always-on
  rule lands in that host's rules file as one marked block.
- **`install-profile.json`** says which skills each target gets and which only run when you name
  them. The defaults come from the 360-run benchmark: `n-brainstorm`, `n-spec`, `n-problem-solving`,
  `n-cicd` and `n-cook` are explicit-only (plus the process skills adapted from AgentKit, below), and Codex doesn't get a second `n-skill-creator`.
- **Antigravity's 24 KB cap is checked.** `n-skill-creator` is 33.5 KB and agy loads only the first
  24,000 bytes; the installer says so, and `--strict` makes it an error.
- **Uninstall works on every target.** It removes exactly the files the install recorded, and
  leaves your own skills and rules alone.
- **Nine skills adapted from AgentKit**, each read, checked and cut down for this repo:
  `n-research`, `n-research-prompt`, `n-debug`, `n-security`, `n-databases`, `n-backend-development`,
  `n-web-testing`, `n-explain`, `n-predict`. References to other AgentKit skills, modes that need
  Claude-only subagents (`--ultra`, `--chain`), unsourced statistics and auto-commits were removed.
  `n-research`, `n-research-prompt`, `n-explain`, `n-predict` and `n-debug` are explicit-only, so they add no
  per-session cost until you call them; `n-debug` only diagnoses and hands the fix to `n-fix`.
- **Breaking:** `--target` now names a host. The old meaning, "install into this folder", is
  `--dest <dir>`; `--plugin` and `--flat` are gone because the layout follows the target.

## What's new in 0.5.0

- **`n-scenario`** — edge cases across 12 dimensions, turned into test anchors. `n-plan` runs it
  automatically for `--tdd` or high-risk work; `planner`, `plan-reviewer` and `tester` consume it.
- **`n-sumup`** — a short, evidence-first recap at the end of `n-cook` and `n-fix`.
- **`n-fix` has a root-cause gate** — reproduce first, state symptom / repro / root cause with
  `file:line` / why now / blast radius before any edit, then a regression test that must fail on
  the pre-fix code.
- **`n-cicd` is one skill** — the Dokploy and Azure-K8s standards are now its two reference files.
- **The simplify hook actually fires on Antigravity** — it reads `TargetFile`, matches
  `multi_replace_file_content`, emits valid `injectSteps`, and triggers once per run.
- **Review subagents are read-only by allowlist** (`scout`, `plan-reviewer`, `code-reviewer`).
- **Animated installer** — a pixel-art banner with the agent marks circling the title, spinners,
  progress bar, summary box; plain output in CI. Installed skills are summed up in a few lines
  (`--verbose` lists each one).

---

## Upgrading from `skills`

The project is now **normalSkills** (package/CLI/plugin ID: `normalskills`). The old `skills` CLI
alias and `.skills-manifest*`/managed-rule markers remain compatible. Antigravity installs use
`plugins/normalskills` by default; a recognized older `plugins/skills` installation is updated in
place rather than duplicated. Its namespace becomes `/normalskills:<skill>`. Local checkout folders
may keep their old name. Flat-host skill names such as `$n-plan` and `$n-orchestration` do not change.

## Install

### Requirements

- Node.js 16 or newer, with npm/npx available in the same terminal.
- The GitHub package route also needs Git available to npm. On macOS, check `git --version`;
  an executable on PATH is not enough if it only opens a missing developer-tools prompt.
- Python is optional and only used by Antigravity's simplify hook.

### macOS or a machine without Git

Download the package directly instead of asking npm to resolve a Git repository:

```bash
npx --yes --allow-remote=all --package=https://codeload.github.com/nguyenquocan0101/normalSkills/tar.gz/refs/heads/main normalskills install --target codex
```

Replace `codex` with your host (`claude`, `opencode`, `copilot`, `orca`, `agy` or
`antigravity-ide`); add `--scope global` for all projects. Run it from the project you want the
skills in. This route still needs Node/npm and network access, but does not need Git or an SSH key.

### From GitHub

```bash
npx --yes --allow-git=all --allow-remote=all --package=github:nguyenquocan0101/normalSkills normalskills install --target <host>                  # this project only
npx --yes --allow-git=all --allow-remote=all --package=github:nguyenquocan0101/normalSkills normalskills install --target <host> --scope global   # every project
```

`<host>` is one or more of `agy`, `antigravity-ide`, `claude`, `codex`, `opencode`, `copilot`,
`orca`, comma-separated. Leave it out only when the project has one unambiguous host configuration; otherwise the
installer shows a list to pick from (outside a terminal, such as CI, it stops and asks for `--target`). A shared `.agents/` folder alone does not identify a host.
`-g` is short for `--scope global`.

For Antigravity, `--scope global` installs into `~/.gemini/config/plugins/normalskills/`, which the CLI and
the IDE read for every workspace — so nothing appears inside the project, by design. Pick one scope
per host; installing both makes every skill show up twice.

These commands name both the package and its `normalskills` executable explicitly. Prefer the
direct tarball route if Git resolution or executable inference fails; copying only a repository
URL into the command position is not the same as specifying `--package=...`.

### Installation errors

`ENOENT` / `errno -2` / "No such file or directory" means an executable or path could not be
found. The line after `syscall` and the reported `path` identify what is missing; the number alone
does not identify the cause.

| Error detail | What to check |
|---|---|
| `EALLOWREMOTE`, fetching packages of type "remote" disabled | Use `npx --yes --allow-remote=all --package=... normalskills ...`; the flag must precede the command name |
| `EALLOWGIT`, fetching Git dependencies disabled | Prefer the Git-free tarball command, or explicitly opt into Git for that invocation with `--allow-git=all` |
| `spawn git`, `path git` | Run `git --version` in that terminal, or use the direct tarball command above |
| `env: node: No such file or directory` | Node is not on that terminal's PATH; confirm `node --version` and `npm --version` |
| `Cannot find module .../bin/install.js` after cloning | Use the real clone path; the example `node normalSkills/bin/install.js ...` is run from its parent directory |
| `choose --target ...` | Select an explicit host; a shared `.agents/` directory is intentionally ambiguous |

The tarball route was verified on Windows with npm 10.9.8 and npm 12.2.3, using fresh npm caches
and an intentionally unavailable Git executable. On npm 12, `--allow-remote=none` reproduced
`EALLOWREMOTE`; the same installation succeeded with `--allow-remote=all`. This checks npm policy
handling and Git independence; it is not a claim of native macOS testing.
When reporting a failure, include the exact command, operating system and the complete error
block containing `code`, `syscall` and `path`, with private information removed.

### From a local clone

Nothing to publish, nothing to fetch — and the only method that works offline. Run it **from the
project you want the skills in**:

```bash
git clone https://github.com/nguyenquocan0101/normalSkills.git
node normalSkills/bin/install.js install --target codex
```

Already have the repo on disk? Point at it directly — the path syntax depends on your shell:

| Shell | Command |
|---|---|
| Git Bash / MINGW64 | `node /c/src/normalSkills/bin/install.js install --target codex` |
| cmd | `node C:\src\normalSkills\bin\install.js install --target codex` |
| PowerShell | `node C:\src\normalSkills\bin\install.js install --target codex` |
| macOS / Linux | `node ~/src/normalSkills/bin/install.js install --target codex` |

### Verify the install

Every host except opencode can list its skills without calling a model. Run these from the project
(or anywhere, for a global install):

| `--target` | Check | Expect |
|---|---|---|
| `codex`, `orca` | `codex debug prompt-input hi` | your skills in the `<skills_instructions>` list, minus the explicit-only ones; the rules block under AGENTS.md |
| `copilot` (and `orca`) | `copilot skill list --json`, `copilot instruction list` | the skills with a `path` under `.github/skills` or `~/.copilot/skills`; the instructions file |
| `claude` | `claude -p hi --output-format stream-json --verbose` | the `"subtype":"init"` line lists the skills and agents |
| `agy`, `antigravity-ide` | `agy plugin validate --json` in the plugin folder (below) | 29 skills (all but `n-ui-ux`), 10 agents, 1 rule |
| `opencode` | no CLI lister — type `/` in a session | the skills, minus the explicit-only ones |

The Copilot CLI reads the same folders as Copilot in VS Code, so it stands in for the IDE. For
Antigravity, four checks, about two minutes, worth doing once per machine:

1. **The plugin parses.** `agy plugin validate` reads `plugin.json` from the *current* directory,
   so change into the plugin folder first — running it from the project root fails with
   `missing plugin.json`:

   | Shell | Command |
   |---|---|
   | Git Bash | `cd .agents/plugins/normalskills && agy plugin validate` |
   | cmd | `cd /d .agents\plugins\normalskills && agy plugin validate` |
   | PowerShell | `cd .agents\plugins\normalskills; agy plugin validate` |

   For a global install the folder is `~/.gemini/config/plugins/normalskills` (cmd:
   `cd /d %USERPROFILE%\.gemini\config\plugins\normalskills`).
2. **The skills are listed.** In a new session, type `/normalskills:` — all 29 skills (every one
   but `n-ui-ux`) should autocomplete.
3. **Subagents have tools.** Ask the agent to spawn `scout` to grep for something. If it reports
   it has no tools, see `agents/README.md`.
4. **The hook fires.** Let the agent edit any code file, then look for
   `.skills/simplify-state.json` at the workspace root. Missing → `hooks/README.md`.

### Uninstall

```bash
npx --yes --allow-git=all --allow-remote=all --package=github:nguyenquocan0101/normalSkills normalskills uninstall --target <host>                  # project install
npx --yes --allow-git=all --allow-remote=all --package=github:nguyenquocan0101/normalSkills normalskills uninstall --target <host> --scope global   # global install
```

Pass the same `--target` and `--scope` you installed with, or it looks in the wrong place and
reports nothing to remove. For Antigravity it deletes the plugin folder. Everywhere else it removes
exactly the files the install recorded in `.skills-manifest.<target>.json` beside the skills, then
the rules block — your own skills and the rest of your rules file stay.

### Where it goes

```
.agents/plugins/normalskills/
├── plugin.json
├── hooks.json          the simplify hook, read from here — your hooks.json is untouched
├── skills/             the 30 skills
├── agents/             the ten subagent definitions
├── rules/core.md       the always-on rule (evidence before "done")
├── hooks/              the hook script
└── references/         shared contracts the workflows link to
```

Antigravity scans `.agents/plugins/` (and `~/.gemini/config/plugins/` globally) and loads a
plugin's `skills/`, `agents/`, `rules/` and `hooks.json` automatically. Installing as a plugin
rather than scattering files means three things: your own `.agents/skills/` and `.agents/hooks.json`
are never touched, the folder layout is identical to this repo so every relative link inside the
workflows keeps resolving, and uninstalling is deleting one directory.

If your project uses the older `.agent/` or `_agents/` customization root, the installer reuses
whichever one is already there instead of creating a second one beside it.

The hook is a Python script, and the installer writes whichever interpreter it finds into
`hooks.json` — `python3` on Linux and macOS, `py -3` or `python` on Windows, which is where a
hardcoded `python3` would otherwise fail silently. If no interpreter is on PATH the install still
succeeds and says so; the hook simply never fires until you install Python or rerun with
`--python <command>`.

### Options

```
normalskills install [options]

  --target, -t <h>  host(s): agy | antigravity-ide | claude | codex | opencode | copilot | orca
                    (default: detect an unambiguous host; otherwise require --target)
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

`--dry-run` prints, per target, the skills folder and which other hosts read it, each skill with
how it was changed for this host, where the role briefs, references and rules go — and whether a
rules file is created or gets a block appended to it. It writes nothing.

In a terminal the installer draws a banner and a summary box. Piped into a file, run in CI, or with
`--no-anim`, the same information comes out as plain lines — no escape codes, no delays. On an
old Windows console without Unicode support it falls back to ASCII glyphs.

Re-running is safe and updates what it installed before. A file it finds that it didn't install is
left alone unless you pass `--force`, and so is a skill folder of the same name that isn't its own.

### Per host

| `--target` | Skills land in (project / global) | Rules | Explicit-only by | Subagents |
|---|---|---|---|---|
| `agy`, `antigravity-ide` | `.agents/plugins/normalskills/` / `~/.gemini/config/plugins/normalskills/` | plugin `rules/core.md` | description | yes, in the plugin |
| `claude` | `.claude/skills/` / `~/.claude/skills/` | `CLAUDE.md` / `~/.claude/CLAUDE.md` | `disable-model-invocation` | `.claude/agents/`, tools mapped to `Read, Grep, Glob, Bash` |
| `codex` | `.agents/skills/` / `~/.agents/skills/` | `AGENTS.md` / `~/.codex/AGENTS.md` | `agents/openai.yaml` | run inline |
| `opencode` | `.opencode/skills/` / `~/.config/opencode/skills/` | `AGENTS.md` / `~/.config/opencode/AGENTS.md` | `disable-model-invocation` | run inline |
| `copilot` | `.github/skills/` / `~/.copilot/skills/` | `.github/copilot-instructions.md` / `~/.copilot/copilot-instructions.md` | `disable-model-invocation` | run inline |
| `orca` | `.agents/skills/` / `~/.agents/skills/` | `AGENTS.md` / — | both of the above | run inline |

Sources for every cell, what each host was probed with, and which hosts read each other's folders
are in `references/host-compatibility.md`. The hook only exists for Antigravity; see
`hooks/README.md` for wiring it elsewhere.

**Which skills, and which only run by name.** `install-profile.json` holds one list of
explicit-only skills plus per-target exclusions. A skill there stays installed and callable
(`/n-brainstorm`, `$n-brainstorm`, `/normalskills:n-brainstorm`), but the model stops loading it on its own —
which in the benchmark is where the token cost came from, with no score gain. Edit the file to
change it; `--skills` narrows a single run.

### By hand

```bash
git clone https://github.com/nguyenquocan0101/normalSkills.git
cp -r normalSkills .agents/plugins/normalskills
```

The repo layout *is* the plugin layout, so a plain copy works — but the hook command in
`hooks.json` says `python3`, which doesn't exist on a default Windows install; edit it to
`py -3` or use the installer. Or skip installing altogether and point your agent at `SKILL.md` in
the repo root — it is a dispatcher that routes to the right workflow, which is the natural way to
use this with Codex or any agent you hand a directory to.

---

## Using it

Skills trigger on their own from what you ask ("plan this", "fix this bug", "what edge cases
should we test?"), or explicitly. In Antigravity a plugin's skills are namespaced, so they never
collide with built-in commands or with another plugin's `n-fix`:

```
/normalskills:n-brainstorm   /normalskills:n-spec      /normalskills:n-scenario   /normalskills:n-plan    /normalskills:n-cook
/normalskills:n-fix          /normalskills:n-sumup     /normalskills:n-cicd       /normalskills:n-problem-solving   …
```

Choose the shortest route that fits:

```mermaid
flowchart LR
    Request[Developer request] --> Size{Work shape}
    Size -->|Small and clear| Direct[Direct edit + checks]
    Size -->|Feature| Plan[plan]
    Size -->|Bug| Fix[fix]
    Size -->|Independent tasks| Orch[orchestration]
    Plan --> Cook[cook + verification]
    Fix --> Review[n-code-review]
    Cook --> Review
    Orch --> API[Worker A: API]
    Orch --> UI[Worker B: UI]
    API --> Integrate[Integrate + checks]
    UI --> Integrate
    Integrate --> Review
    Review --> Result[Outcome + evidence]
    Result -.->|Continue later| Handoff[handoff]
```

Orchestration uses available host workers; without worker tools it runs the same dependency graph
serially. It is a skill protocol, not a background scheduler. Workers need explicit ownership and
the integrated change is checked again.

```text
/normalskills:n-orchestration "Build API and UI with separate ownership, then review"
/normalskills:n-code-review
/normalskills:n-handoff
```

Those examples use Antigravity's plugin namespace. On another host invoke the skill by its local
name (for example `$n-orchestration` in Codex); these are agent prompts, not shell commands.
Our `n-orchestration` is independent of Orca. If the host already has Orca's skill with that name,
use the namespaced plugin or a separate project install and inspect the installer's collision
warnings; do not replace the official skill just to try this one.

Artifacts live in fixed places (`plans/{slug}/spec.md`, `scenarios.md`, `plan.md`, phase files,
`feature_list.json` beside each plan) so each workflow finds what the previous one wrote —
see `references/artifact-layout.md`.

---

## What's inside

```
plugin.json         Antigravity plugin manifest
hooks.json          plugin-level hook config (the simplify trigger)
SKILL.md            dispatcher — routes to one workflow, for repo-level use
skills/             the 30 skills
agents/             ten subagent definitions the workflows spawn
hooks/              the simplify trigger script
rules/core.md       the always-on rule each host gets in its own rules file
references/         shared contracts every workflow agrees on
install-profile.json which skills each target gets, and which run only by name
bin/install.js      the installer   (hosts.js: where each host loads things; transform.js: the
                    per-host rewrites; ui.js: its zero-dependency terminal UI)
test/               node --test
```

### The workflows

| Workflow | Use it for |
|---|---|
| `n-orchestration` | Coordinate dependent tasks and available workers; ownership, attempts, integration and verification |
| `n-code-review` | Read-only review of a diff, commit, PR or scoped code path using evidence-backed findings |
| `n-handoff` | Save a continuation note for a fresh session or model without launching workers |
| `n-brainstorm` | Explore alternatives before committing, then write a spec and a report |
| `n-spec` | Write the spec directly — the direction is already decided |
| `n-scenario` | Edge cases across 12 dimensions, turned into test anchors before code is written |
| `n-plan` | Research, edge cases, split into phases, red-team the plan, hand off to `n-cook` |
| `n-cook` | Implement a plan phase by phase, with test, simplify and review gates |
| `n-fix` | Scout → reproduce → root-cause gate → fix → regression test → review, for a specific bug |
| `n-sumup` | Recap finished work: outcome, what was verified and what wasn't, decisions, what is left |
| `n-cicd` | Scaffold or audit a Docker → registry → deploy pipeline, on the Dokploy or Azure-K8s track |
| `n-frontend-mindset` | Product UI: app screens, dashboards, tables, forms — and reviewing them |
| `n-design-taste-frontend` | Marketing surfaces: landing pages, portfolios, campaign sites, redesigns |
| `n-minimalist-ui` | One specific look: warm monochrome, editorial, flat bento, document-style |
| `n-ui-ux` | In-app UI as a designer would do it: brief, 2–3 wireframes, the user picks, build, probe at five widths; written in Vietnamese, vendored from [evondevKit](https://github.com/evondev/evondevKit) (explicit; not installed for Antigravity) |
| `n-design` | Brand and visual assets: logo, corporate identity, slide deck, banner, social image, icon set, poster; adapted from AgentKit's `ak-design`, its image scripts need `GEMINI_API_KEY` (explicit) |
| `n-problem-solving` | The work is stuck and you need a different way to think about it |
| `n-skill-creator` | Create, validate, evaluate or improve a skill |
| `n-debug` | Diagnose to a proven root cause — incidents, CI failures, logs, performance, test pollution — then hand off to `n-fix` (explicit) |
| `n-security` | Secret, dependency and code-pattern scan, STRIDE/OWASP review, red-team personas, guarded fixes that are never committed for you |
| `n-databases` | PostgreSQL and MongoDB: schema design, queries, indexes, migrations, performance |
| `n-backend-development` | APIs and backend services in Node.js, Python or Go: design, auth, security, caching, testing |
| `n-web-testing` | Playwright, Vitest and k6: unit, E2E, load, visual and accessibility tests |
| `n-research` | Source-backed technical research written up as a decision-ready report (explicit) |
| `n-research-prompt` | One-paragraph research brief to hand to a researcher or deep-research tool (explicit) |
| `n-docs-seeker` | Version-pinned library and framework docs via Context7 `llms.txt`, with a fallback chain to official docs, tags and installed code |
| `n-platform-reach` | Read-only platform content — YouTube/Bilibili subtitles, Reddit, X, GitHub issues and PRs, V2EX, Xiaohongshu — through the agent-reach CLI, with `gh`/`yt-dlp` fallbacks (explicit) |
| `n-repo-study` | How another repository implements a feature, compared with this project, ending in adopt / adapt / port / skip (explicit) |
| `n-explain` | Explain a concept, code path or system; `--eli5`, `--html` (explicit) |
| `n-predict` | Five personas review a proposed change and return GO / CAUTION / STOP (explicit) |

### The subagents

`researcher`, `planner`, `plan-reviewer`, `scout`, `debugger`, `tester`, `code-reviewer`,
`project-manager`, `docs-manager`, `git-manager`. Use separate contexts for substantial investigation
and review; management work stays with the main agent unless delegation adds value. A fresh
review context helps separate implementation assumptions from the evidence. Commit and push
require user authorization. `scout`, `plan-reviewer` and `code-reviewer` carry a
`tools` allowlist with no file-editing tool, so they report rather than quietly fix; `researcher`
is read-only by instruction (see `agents/README.md` for why, and a one-minute check for your build).

Subagents run in Antigravity's sandbox by default, which has no network beyond the domains you
allowed — if `tester` needs `npm ci` or a database, `agents/README.md` says what to change.
Without subagent support nothing breaks — each workflow says to run the role inline instead.

### The shared contracts

| File | Covers |
|---|---|
| `references/artifact-layout.md` | Where `spec.md`, `scenarios.md`, `plan.md`, phase files and `feature_list.json` live; project-root resolution; the `.skills.json` config |
| `references/review-rubric.md` | Evidence-backed findings, severity, requirements and continuation gates |
| `references/host-compatibility.md` | What each host offers for subagents, hooks, task lists and slash commands; where the installer puts things per host, with sources and probe results; known Antigravity limits |

---

## Host support

`references/host-compatibility.md` has the full table. The parts worth knowing before you wire
anything:

**Antigravity supports exactly five hook events** — `PreToolUse`, `PostToolUse`, `PreInvocation`,
`PostInvocation`, `Stop` — configured in `.agents/hooks.json` (workspace), `~/.gemini/config/hooks.json`
(global) or a plugin's own `hooks.json`. There is no `PostEdit`, `SessionStart`,
`UserPromptSubmit`, `SubagentStop` or `PreCompact`, so a config ported from another agent will
carry entries that never fire and never warn. Only `matcher` on the two tool events does anything;
the other three ignore it. Hooks run synchronously inside the agent loop, so a slow hook is felt
as a slow agent.

The shipped hook uses `PostToolUse` to count what the agent edited — Antigravity's edit tools are
`write_to_file`, `replace_file_content` and `multi_replace_file_content`, with the path in
`args.TargetFile` — and `PostInvocation` to trip a threshold, which `n-cook` Step 3 reads before
code review. Tool events depend on the build (confirmed on CLI 1.2.14) and edits made inside a
subagent don't fire the parent's hooks; `hooks/README.md` has the details and the check.

Antigravity discovers skills at `.agents/skills/` and `~/.gemini/config/skills/`, subagents at
`.agents/agents/<name>.md` (spawned with `invoke_subagent`), rules at `.agents/rules/`, and all
of those again inside any plugin under `.agents/plugins/<name>/` — which is why installing as a
plugin needs no merging into your own config. Workflow markdown files are capped at 12,000
characters each — relevant if you wrap one of these skills as a `/command`.

---

## Development

The walkthrough source is `docs/demo/overview.html`. Open it locally to preview or pause it.
To regenerate the GIF, MP4 and poster, run `node docs/demo/render.cjs` with Chromium, FFmpeg and
`playwright-core` available. Set `BROWSER_PATH` and `PLAYWRIGHT_MODULE` if using existing local
installations. These are optional documentation tools, not harness runtime dependencies.


```bash
node --test                                               # transforms + install/uninstall per target
node bin/install.js install -t codex,claude --dry-run       # see the plan without writing
node bin/install.js install -t codex -g --home /tmp/h       # global install into a scratch home
node bin/install.js install -t opencode --dest /tmp/x       # skills into a scratch folder
node bin/install.js list                                    # skills, explicit-only marked
for s in skills/*/; do python3 skills/n-skill-creator/scripts/quick_validate.py "$s"; done
```

The repo root doubles as the plugin root, so `cp -r . <somewhere>/.agents/plugins/normalskills` is a
valid install and the installer is a convenience, not a build step. Keep it that way: anything
that only works after running the installer is a layout the plugin can't express.

Line endings are normalised to LF via `.gitattributes`; if you're on Windows, run
`git add --renormalize .` once after cloning rather than committing CRLF churn.

Every `SKILL.md` stays under 500 lines, and no skill contains another `SKILL.md`. When one grows
past that, push the detail into its own `references/` folder and leave a table in `SKILL.md`
saying which file to read when — that is what keeps a workflow from filling the context with
rules for a task you aren't doing.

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
- `skills/n-repo-study/` — written after AgentKit's `ak-xia`, whose source declares no license; see `NOTICE.md`
- `skills/n-debug/` — partly from [obra/superpowers](https://github.com/obra/superpowers) (MIT); the
  AgentKit source declares no license, see `NOTICE.md`

Read `NOTICE.md` before redistributing or publishing. Note that some hosts ship their own
`skill-creator`; this copy is named `n-skill-creator`, but two skill creators still compete for the
same requests, so the installer leaves it out for Codex and Orca.
