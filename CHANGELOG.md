# Changelog

## 0.8.0

- **Breaking: every skill name starts with `n-`** — `/n-brainstorm`, `$n-plan`,
  `/normalskills:n-fix` — so none collides with a host's built-in command or another collection's
  skill. Reinstalling over an older install removes the unprefixed folders this tool wrote (only
  those listed in its manifest, or a 0.5 plugin folder); a folder of the same name that you wrote
  yourself is left alone.
- **`n-design`** — AgentKit's `ak-design` skill (2.3.1), copied whole with its style data, search
  and Gemini scripts, and pointed at this harness's skills instead of AgentKit's: logos, corporate
  identity mockups, HTML slide decks, banners, social images, SVG icons and posters. Explicit-only;
  the image scripts need `GEMINI_API_KEY` and `pip install google-genai pillow`.
- **`n-ui-ux`** — evondevKit's `ui-ux` skill (commit `5a892ce`), vendored with its references,
  `audit.sh` and `probe.mjs`, without its update check. Explicit-only; it sits beside the three
  frontend skills rather than replacing them.
- **Research skills.**
  - `n-docs-seeker` answers from the docs of the version the project actually uses: pin the
    version, resolve the Context7 library ID, fetch topic-scoped `llms.txt`, fall back to official
    `llms.txt`, the tagged repository, the changelog and the installed package.
  - `n-platform-reach` reads what generic fetch misses (subtitles, threads, comments, Chinese
    platforms) through [agent-reach](https://github.com/Panniantong/agent-reach) when installed,
    with `gh` and `yt-dlp` fallbacks. Read-only; never logs in or asks for credentials.
  - `n-repo-study` studies a feature in another repository and compares it with this one; porting
    goes to `n-plan`.
  - `n-research` points to these three (with inline fallbacks, since two are explicit-only) and
    runs one gap round before it writes the report.
- **Product UI.** `n-frontend-mindset` gains code-structure, form-control and icon/action rules, a
  `PRODUCT.md`/`DESIGN.md` project-context loop, a /20 technical review score and
  `scripts/ui-lint.mjs`, a dependency-free checker for the bans and accessibility rules. The review
  rubric, `planner`, `n-plan` and `n-cook` read the design context and run ui-lint on UI work.
- **Rules from side-by-side app builds:** tables reflow at narrow widths, every filter has a
  visible label, status is never shown by colour alone, fonts carry Vietnamese glyphs, content
  stays visible without animation, the delete test and name swap, no em dash in UI copy, no
  sideways scroll at any width, and a workflow for rebuilding a screen from a screenshot, mockup or
  recording. `n-design-taste-frontend` has the same checks in its pre-flight list.
- `n-plan` researches only the questions the request leaves open; `n-databases` and `n-scenario`
  make case-insensitive rules fold accented letters.
- **Installer:** a pixel-art banner with agent marks circling the title, a compact skill summary
  (`--verbose` lists each skill), and a list of hosts to pick from when run in a terminal (outside
  one it still asks for `--target`).
- `n-skill-creator` fits Antigravity's 24 KB `SKILL.md` limit, and the tests check every
  Antigravity skill against it. The spec template link in `n-spec` is fixed.

## 0.7.0

- **`n-orchestration`** — a portable coordinator built for this collection, inspired by Orca's
  task/attempt separation. Reuses existing skills; native workers when available, serial fallback
  otherwise. [Research and design decisions](skills/n-orchestration/references/design-notes.md).
- **`n-code-review`** — review directly without invoking an implementation pipeline.
- **`n-handoff`** — compact continuation notes with workspace state, decisions and verification.
- **Visual guide** — Mermaid workflow map plus a reproducible 20-second GIF/MP4 walkthrough.
- **Renamed to normalSkills** (package/CLI/plugin ID `normalskills`); see "Upgrading from
  `skills`" in the README.

Workflow simplification:

- Phase state lives at `plans/{slug}/feature_list.json`, beside its plan. Root-level legacy state
  stays untouched; recreate plan-local state and reverify completed phases before resuming it.
- Fast planning no longer selects fast implementation. `cook --fast` still runs meaningful checks
  and self-review; high-risk plans default to hard verification.
- Cook continues authorized phases without routine confirmation. Useful tests stay with changes;
  there is no keep/discard prompt or scratch-test ledger.
- Reviews use evidence-backed findings and severity gates instead of numeric scores, checking
  requirements before quality. Management roles are optional; commit/push require authorization.

## 0.6.0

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
  `n-cicd` and `n-cook` are explicit-only (plus the process skills adapted from AgentKit, below),
  and Codex doesn't get a second `n-skill-creator`.
- **Antigravity's 24 KB cap is checked.** `n-skill-creator` was 33.5 KB and agy loads only the first
  24,000 bytes; the installer says so, and `--strict` makes it an error.
- **Uninstall works on every target.** It removes exactly the files the install recorded, and
  leaves your own skills and rules alone.
- **Nine skills adapted from AgentKit**, each read, checked and cut down for this repo:
  `n-research`, `n-research-prompt`, `n-debug`, `n-security`, `n-databases`, `n-backend-development`,
  `n-web-testing`, `n-explain`, `n-predict`. References to other AgentKit skills, modes that need
  Claude-only subagents (`--ultra`, `--chain`), unsourced statistics and auto-commits were removed.
  `n-research`, `n-research-prompt`, `n-explain`, `n-predict` and `n-debug` are explicit-only, so they
  add no per-session cost until you call them; `n-debug` only diagnoses and hands the fix to `n-fix`.
- **Breaking:** `--target` now names a host. The old meaning, "install into this folder", is
  `--dest <dir>`; `--plugin` and `--flat` are gone because the layout follows the target.

## 0.5.0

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
- **Animated installer** — banner, spinners, progress bar, summary box; plain output in CI.
