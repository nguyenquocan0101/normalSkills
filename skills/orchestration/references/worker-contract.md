# Worker contract and recovery

The coordinator is the only writer of the run table. Native tool handles are runtime-issued;
task IDs and attempt IDs below are coordinator-local labels, never substitutes for tool handles.

## Dispatch brief

```text
Task: <run-local ID>   Attempt: <new label for this dispatch>
Workspace/base: <absolute workspace, branch/commit or relevant snapshot>
Skill: <exact installed SKILL.md path to read>
Goal: <bounded outcome>
Inputs/dependencies: <verified upstream results, requirements>
Owned files: <exclusive paths, or read-only>
Constraints: <user intent, existing changes to preserve, excluded work>
Acceptance: <commands/observable behavior>
Return: task + attempt, outcome, changed files, checks/results, blockers, next action
Result path: <unique file if persistent output is needed>
```

Workers report only their scope and return blockers promptly. They do not edit run state,
other workers' files or shared plan/phase state. A new dependency or ownership conflict goes
back to the coordinator before editing. No further delegation unless explicitly assigned.

## Result acceptance

1. Match task, attempt and recorded runtime handle; ignore stale completion from superseded attempts.
2. Confirm returned files stay within ownership and inspect unexpected changes before integration.
3. Inspect artifacts and check actual behavior. Distinguish a completed audit that found defects
   from a worker that could not execute the audit; neither automatically satisfies an implementation task.
4. Integrate independent patches serially and run acceptance checks against the final workspace.
5. Mark verified only when the requested outcome has evidence. Record remaining unverified coverage.

## Failure and cancellation

- Missing input: mark blocked, request only the missing decision and continue unrelated tasks.
- Failed check: capture the exact failure; revise the hypothesis or scope before retrying. Limit
  retries to two per task by default; then surface the blocker instead of starting an endless loop.
- Unresponsive worker: inspect it with available tools; cancel only the recorded worker owned by
  this run. Confirm it stopped before starting another writer on the same files. If cancellation
  cannot be confirmed, leave the task blocked and report the limitation.
- Host interruption: local Markdown preserves evidence, not a live scheduler. It cannot promise
  background supervision or guaranteed worker termination. Do not claim these capabilities.

## Resume

Read the run file, live worker state, git status and result artifacts. A running row whose worker
no longer exists becomes blocked until its output and partial changes are inspected. A reported
row must still pass coordinator verification. Previously verified results whose inputs or code
changed need revalidation. Redispatch only after confirming the previous attempt is inactive.

Keep isolated worktrees and useful artifacts for inspection. Do not delete them, reset user edits,
or force a conflicting integration just to make the run look complete.
