# Host compatibility

These workflows are Markdown-first on purpose: the reasoning is the product, and the host-specific
machinery (subagents, hooks, task lists, slash commands) is an integration point, not a
prerequisite. When something named here isn't available, do the equivalent step inline, keep the
same artifacts, tests and gates, and say in one line which fallback you used. Silently skipping a
verification gate is the one failure mode that matters.

## What the workflows ask for, and where it lives per host

| Workflow asks for | Antigravity | Claude Code | Codex, opencode, Copilot, Orca |
|---|---|---|---|
| A skill (`SKILL.md`) | `<plugin>/skills/<name>/`, invoked as `/normalskills:<name>` | `/<name>` | `$<name>` (Codex), `/<name>` (Copilot), `@<name>` (opencode) — or name it in the prompt |
| A named subagent (`researcher`, `tester`, ...) | `<plugin>/agents/<name>.md`, spawned with `invoke_subagent` | `.claude/agents/<name>.md`, spawned with the Task tool | none — run the role inline, in order, from `references/roles/<name>.md` |
| A lifecycle hook | a plugin's own `hooks.json` (see below) | `.claude/settings.json` `hooks` | none — do the check inline |
| A task / todo list | the agent's own plan + task artifacts | `TodoWrite` | a `- [ ]` checklist written into `plan.md` |
| Ask the user a question | ask in the chat turn and wait | `AskUserQuestion` | ask in the chat turn and wait |

The installer puts the ten role definitions where the host can use them: as subagents on
Antigravity and Claude Code, and as plain briefs under `references/roles/` everywhere else, where it
also rewrites "spawn `tester`" into "run the `tester` role inline". Either way the role still
happens — in the same order, with its output section kept.

## Antigravity: hooks

Antigravity supports exactly **five** hook events. There is no `PostEdit`, `SessionStart`,
`UserPromptSubmit`, `SubagentStop` or `PreCompact` — if you have ported a config from another
agent, those entries are inert.

| Event | Fires | Matcher | Useful output |
|---|---|---|---|
| `PreToolUse` | before a tool runs | regex on tool name | `decision`: `allow` / `deny` / `ask` / `force_ask` / `deny_unless_prior_grant`, plus `reason`, `permissionOverrides` |
| `PostToolUse` | after a tool completes | regex on tool name | `{}` — side effects only |
| `PreInvocation` | before the model is called | ignored | `injectSteps` |
| `PostInvocation` | after each model invocation | ignored | `injectSteps`, `terminationBehavior`: `force_continue` / `terminate` |
| `Stop` | when execution terminates | ignored | `decision`: `continue`, plus `reason` |

Config file, workspace first then global:

- `<workspace>/.agents/hooks.json`
- `~/.gemini/config/hooks.json`
- plugin hooks: `.agents/plugins/<plugin>/hooks.json`, `~/.gemini/config/plugins/<plugin>/hooks.json`

The plugin path is the one this collection uses when installed normally, because a plugin's
`hooks.json` is read as its own file — your workspace config is never merged into or overwritten.

Shape — note that `PreToolUse` / `PostToolUse` wrap their handlers in a `matcher` object while the
other three take handler entries directly:

```json
{
  "my-hooks": {
    "enabled": true,
    "PreToolUse":  [{ "matcher": "run_command", "hooks": [{ "type": "command", "command": "./h.sh", "timeout": 30 }] }],
    "PostToolUse": [{ "matcher": "edit_file|write_file", "hooks": [{ "type": "command", "command": "./h.sh" }] }],
    "PreInvocation":  [{ "type": "command", "command": "./h.sh" }],
    "PostInvocation": [{ "type": "command", "command": "./h.sh" }],
    "Stop":           [{ "type": "command", "command": "./h.sh" }]
  }
}
```

Every hook receives JSON on stdin carrying `conversationId`, `workspacePaths`, `transcriptPath`,
`artifactDirectoryPath` and `modelName`, plus event-specific fields (`toolCall` and `stepIdx` for
tool events, `invocationNum` for invocation events, `terminationReason` and `fullyIdle` for
`Stop`). Three things to design around:

- **The event name is not in the payload.** Pass it yourself as a command-line argument if one
  script serves several events.
- **Hooks run synchronously inside the agent loop.** A slow hook is felt as a slow agent. Default
  timeout is 30 seconds; keep handlers well under it.
- **Only `command` handlers exist.** There is no inline-script or HTTP handler type.
- **`injectSteps` takes objects, not strings.** Each entry is `{"ephemeralMessage": "..."}`,
  `{"userMessage": "..."}` or `{"toolCall": {...}}`. A bare string is not a valid step.
- **Tool names and arguments.** File edits arrive as `write_to_file`, `replace_file_content` and
  `multi_replace_file_content` with the path in `args.TargetFile`; shell commands as
  `run_command` with `args.CommandLine` and `args.Cwd`. Match on those, and read anything else
  from your own `transcript.jsonl` rather than guessing.

Limits worth designing around, observed in public captures rather than stated in the docs:

- **Tool events depend on the build.** One capture of Antigravity CLI 1.2.7 saw only
  `PreInvocation`, `PostInvocation` and `Stop` dispatched; `PostToolUse` is confirmed on 1.2.14.
  A hook that guards something important via `PreToolUse` should be checked on your own build.
- **Subagent tool calls do not fire the parent's `PreToolUse`/`PostToolUse`.** A policy hook that
  must also cover subagents cannot rely on workspace tool hooks alone.
- **`force_continue` has no ceiling.** A `PostInvocation` hook returning `terminationBehavior:
  "force_continue"` can loop indefinitely (antigravity-cli issue #1055). Any hook that uses it
  must keep its own counter — and must never emit it from an error path.
- **Relative `command` paths resolve against the launch directory,** not the config file. Launch
  from the workspace root or use absolute paths.
- **Global hook config differs by surface.** The docs give `~/.gemini/config/hooks.json`, and for
  the CLI also `~/.gemini/antigravity-cli/settings.json`. Workspace (`.agents/hooks.json`) and
  plugin hooks are the same on every surface, which is why this collection ships its hook in the
  plugin.

`../hooks/` in this collection ships a working example: the simplify trigger `n-cook` Step 3 reads.

## Antigravity: everything else worth knowing here

- Skills are discovered at `<workspace>/.agents/skills/` and `~/.gemini/config/skills/`; the older
  `.agent/` and `_agents/` spellings of the customization root still resolve. `description` is the
  trigger and is required; `name` is optional and defaults to the folder name, so keep folder and
  `name` identical.
- **Plugins are the cleanest unit of distribution.** A folder under `.agents/plugins/<name>/` (or
  `~/.gemini/config/plugins/<name>/`) with a `plugin.json` is scanned for `skills/`, `agents/`,
  `rules/`, `hooks.json` and `mcp_config.json`. Everything stays in one directory that doesn't mix
  with the user's own customizations, and removing it removes the whole bundle.
- Subagent frontmatter: `name` and `description` are required; `tools`, `mainAgent`, `subagent`,
  `model`, `commandExecutionPolicy` (default `sandbox`), `mcpServers` and `skills`/`plugins` are
  optional. `model` takes `inherit` (default), `flash` or `pro`; `commandExecutionPolicy` takes
  `off`, `auto`, `eager` or `sandbox`. `tools` takes an array of the host's tool names. Only declare
  names the docs show (`view_file`, `grep_search`, `run_command`, plus the edit tools listed in
  the hooks section) — tool names differ between surfaces (the SDK calls them `list_directory`,
  `edit_file`, `start_subagent`), and an unrecognised name is worse than the default. This
  collection's three review roles declare `[view_file, grep_search, run_command]`; see
  `../agents/README.md` for the one-minute check that your build honours it.
- Nested skill folders (a `SKILL.md` inside another skill's directory) are not a documented
  discovery path, so no skill here contains another `SKILL.md`. `n-problem-solving`'s techniques
  live in its `references/` folder as plain Markdown.
- Plugin skills are invoked as `/<plugin>:<skill>` — `/normalskills:n-plan`, `/normalskills:n-fix` for this
  collection — so they don't collide with built-in commands or with another plugin's `fix`. Every
  skill name also starts with `n-`, which keeps the bare names (`/n-plan`) clear of them too.
  `agy plugin validate` reports how a plugin was read.
- Rules live in `.agents/rules/` and `~/.gemini/GEMINI.md`, and workflow markdown files are capped
  at **12,000 characters each**. A `SKILL.md` body over **24,000 bytes** is a problem in two
  observed ways: `agy plugin validate` (1.5.13) reports "only the first 24000 are loaded" for a
  plugin skill, and in the 2026-11 benchmark a skill over 24 KB in `.agents/skills` did not load at
  all. Rule files have the same per-file cap in the docs. Long skills here push detail into
  `references/` for that reason, and the installer warns (`--strict`: fails) above the cap.
- `/plan`, `/boost`, `/goal`, `/learn`, `/schedule`, `/browser`, `/btw`, `/grill-me` and
  `/teamwork-preview` are built-in slash commands. Don't define a workflow that collides with one.

## Where the installer puts things

`bin/install.js install --target <host> --scope project|global` follows this table; `bin/hosts.js`
holds the same rows as code. Hosts move these folders between releases, so every cell has a source,
and each row was checked against the installed CLI on 2026-11-21 where a non-model lister exists.
`~` is the home folder; project paths are relative to where you run the installer.

| `--target` | Skills: project / global | Always-on rules: project / global | Explicit-only switch | Subagents |
|---|---|---|---|---|
| `agy` | plugin `.agents/plugins/normalskills/skills/` / `~/.gemini/config/plugins/normalskills/skills/` | plugin `rules/core.md` (`trigger: always_on`) | none documented — description says "Use only when the user explicitly invokes this skill by name" | native (`agents/`) |
| `antigravity-ide` | same as `agy` | same as `agy` — but the IDE's rules docs don't list plugin rules, so this is unverified on the IDE | same as `agy` | native |
| `claude` | `.claude/skills/` / `~/.claude/skills/` (`$CLAUDE_CONFIG_DIR/skills`) | `CLAUDE.md` (or `.claude/CLAUDE.md`) / `~/.claude/CLAUDE.md` | `disable-model-invocation: true` | native (`.claude/agents/`, tools mapped) |
| `codex` | `.agents/skills/` / `~/.agents/skills/` | `AGENTS.md` / `$CODEX_HOME/AGENTS.md` (`~/.codex`) | `agents/openai.yaml`: `policy.allow_implicit_invocation: false` | inline |
| `opencode` | `.opencode/skills/` / `~/.config/opencode/skills/` | `AGENTS.md` / `~/.config/opencode/AGENTS.md` | `disable-model-invocation: true` | inline |
| `copilot` | `.github/skills/` / `~/.copilot/skills/` | `.github/copilot-instructions.md` / `~/.copilot/copilot-instructions.md` | `disable-model-invocation: true` | inline |
| `orca` | `.agents/skills/` / `~/.agents/skills/` | `AGENTS.md` / none | both `disable-model-invocation` and `agents/openai.yaml` | inline |

Sources:

| Host | Docs | Probe (2026-11-21) |
|---|---|---|
| agy 1.5.13, Antigravity IDE | [skills](https://antigravity.google/docs/skills), [plugins](https://antigravity.google/docs/plugins) (IDE and CLI both read `.agents/plugins/` and `~/.gemini/config/plugins/`), [rules](https://antigravity.google/docs/rules), [customization discovery](https://antigravity.google/docs/customization-discovery) | `agy plugin validate --json` on a project install: 22 skills, 10 agents, 1 rule, 1 hook; `n-skill-creator` body 33,512 B → "only the first 24000 are loaded". The IDE has no CLI lister; same skill and plugin folders per the docs. Its rules tab names only workspace rules, `~/.gemini/AGENTS.md`, `~/.gemini/GEMINI.md` and `~/.gemini/config/rules/`; the one IDE plugin on this machine has no `rules/` to compare with. |
| Claude Code 2.1.329 | [skills](https://code.claude.com/docs/en/skills), [memory](https://code.claude.com/docs/en/memory) | `claude -p --output-format stream-json` init message: all 22 skills and slash commands; `scout` and `plan-reviewer` among agents. |
| Codex CLI 0.171.0 | [skills](https://developers.openai.com/codex/skills) (repo `.agents/skills` up to the root, user `$HOME/.agents/skills`, `openai.yaml` policy), [AGENTS.md](https://developers.openai.com/codex/guides/agents-md) | `codex debug prompt-input`: the 11 auto skills listed, the 10 explicit-only ones absent, the rules block present. User scope resolves to the real profile's `.agents/skills` on Windows regardless of `HOME`. |
| opencode 2.3.0 | [skills](https://opencode.ai/docs/skills/) (also reads `.claude/skills` and `.agents/skills`; `disable-model-invocation`), [instructions](https://opencode.ai/docs/rules/) | Not confirmed: `opencode api --standalone skill.list` returned an empty list in every folder, including ones with skills, and the free model quota was used up. Docs only. |
| GitHub Copilot (VS Code) | [agent skills](https://code.visualstudio.com/docs/agent-customization/agent-skills) (Copilot harness: `.github/skills/`, `~/.copilot/skills/`; `disable-model-invocation`), [instructions reference](https://code.visualstudio.com/docs/agents/reference/custom-instructions-reference) | Copilot CLI 1.0.113, which shares these folders with the VS Code harness: `copilot skill list --json` shows all 22 from `.github/skills` (project) and, before the AgentKit skills were added, all 13 from `~/.copilot/skills` (global, temp home); `copilot instruction list` shows `.github/copilot-instructions.md`. |
| Orca 1.4.265 | [skills CLI](https://github.com/stablyai/orca/blob/main/docs/site/content/docs/cli/skills.mdx); source `src/main/skills/install/skill-install-paths.ts` (`<scope>/.agents/skills`) | The app was not running, so `orca skills installed` could not run. Codex lists the 7 auto skills from an orca install, and Copilot CLI lists all 12 from it (before the AgentKit skills; that shared `.agents/skills` folder now gives Codex 11 auto skills). |

What else reads the same folder, which matters for token cost and duplicates:

- `~/.agents/skills` and `.agents/skills` (codex, orca) are also read by opencode, Copilot CLI and,
  for the project folder, Antigravity. codex and orca write the same folder; the copy installed last
  is the one every host reads, and the installer warns when two targets share it.
- opencode also reads `~/.claude/skills` and `.claude/skills`. Its own `~/.config/opencode/skills` is
  registered later, so the opencode copy wins over same-name skills there.
- Creating `~/.config/opencode/AGENTS.md` stops opencode falling back to `~/.claude/CLAUDE.md`; the
  installer warns before it does that. Codex reads `AGENTS.override.md` instead of `AGENTS.md` when
  both exist; the installer warns about that too.

Rules go into an existing file as one marked block (`<!-- skills:begin … -->` … `<!-- skills:end -->`)
and the rest of the file is never touched. Uninstall removes the block, and the file if the block
was all it held.
