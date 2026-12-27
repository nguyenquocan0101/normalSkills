---
name: n-handoff
description: "Save a concise continuation note for another session or model. Use when asked to hand off, preserve progress, switch agents, or resume a long-running task later. Captures current workspace state, decisions, verification and the next action; does not launch another agent."
---

# n-handoff — Continue in a Fresh Session

Write one useful continuation note, not a transcript or a second project tracker.
Use `n-sumup` for a human-facing recap; this note is for the agent continuing the work.

## Capture

- Confirm the workspace and active plan. In a git repository, read branch, HEAD and
  `git status --short`, including untracked files. No git repository is fine: say so.
- Capture only task-relevant changes, decisions with reasons, constraints and blockers.
- Distinguish checks actually run from proposed checks; include commands and outcomes.
- Use adjacent plan state and Session Notes when present, but compare them with live files.
  Never turn stale notes into fresh verification evidence.
- Redact credentials, signed URLs and incidental personal data. Do not dump raw logs or diffs.

## Write

Use a user-supplied path inside the workspace; otherwise write beside the active plan as
`handoff-YYYYMMDD-HHmmss.md`, or under `plans/handoffs/` when no plan is active. Create only
the needed parent directory. On a name collision, choose a new filename; overwrite only if asked.

Keep these sections, using "Not captured" for unknown facts:

```markdown
# Continue: <task>
## Goal and boundaries
<desired outcome, scope, user constraints>
## Current state
<workspace, branch/HEAD if available, changed files, active plan and phase>
## Decisions
<choices and the reasons a successor needs to preserve>
## Verification
<commands/results; checks not run; known failures>
## Blockers and next actions
<first safe action, then remaining steps and unresolved decisions>
## Source pointers
<files and references needed to validate this note>
```

Return the saved path and a copyable instruction: "Read this note, compare its Current state
with the workspace, and continue from the first safe action." Do not mutate implementation,
commit, start workers or publish anything as a side effect of capturing a handoff.

Inspired by AgentKit's MIT-declared `ak-handoff`, rewritten for this collection without its
runtime, fixed schema or cross-skill dependencies. See `../../NOTICE.md`.
