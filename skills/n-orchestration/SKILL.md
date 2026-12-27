---
name: n-orchestration
description: "Coordinate this collection's skills across dependent tasks and available worker agents. Use for /normalskills:n-orchestration, /n-orchestration, the spelling /orchetration, or an explicit request to split, supervise or resume multi-agent work. Owns task dependencies, file ownership, worker attempts, integration and verification; does not require Orca."
---

# n-orchestration — Coordinate the Skills Harness

This collection's coordinator, independent of Orca. It sequences existing skills and available
workers; it is not a daemon, scheduler or replacement runtime. A skill invocation is an instruction
to an agent, not an executable shell command. Never invent `skills orchestrate` or agent CLI flags.

## 1. Choose the smallest route

- A clear single task goes directly to its owning skill. Do not create a run directory just to route it.
- Use coordination when independent work, staged dependencies or a separate review context pays off.
- User-pinned runtime/model choices take precedence. Confirm they are available before dispatch;
  never silently substitute a different runtime or model.
- Discover the current host's dispatch, messaging, waiting and cancellation tools. Use native
  workers when present. Without them, execute stages serially and explicitly report that fallback.
  Missing mandatory runtime capabilities block only the tasks that need them.

| Task | Owning skill |
|---|---|
| Clarify an unsettled direction | `n-brainstorm` or `n-spec` |
| Produce an implementation plan | `n-plan` |
| Implement an agreed scope | `n-cook` |
| Diagnose / repair a failure | `n-debug` / `n-fix` |
| Independent assessment | `n-code-review` |
| Domain investigation | `n-research`, `n-security`, `n-databases`, `n-backend-development`, `n-web-testing` |
| End or transfer the session | `n-sumup` / `n-handoff` |

Confirm the selected skill exists. Give workers its exact SKILL.md path and relevant inputs;
do not load all skills into every worker or rely on automatic discovery in a fresh process.

## 2. Define the work graph

For a real coordinated run, create `plans/{slug}/orchestration.md` beside an existing plan,
or `plans/orchestration/{slug}/orchestration.md` when no implementation plan exists. Resolve the
project root via `../../references/artifact-layout.md`. Reuse a requested run file on resume.

Keep one task table: ID, goal/skill, dependencies, owned files, acceptance check, state,
current attempt/worker binding, result path. Add the objective, constraints and selected runtime
above it. Use small stable task IDs unique within this run, such as `api`, `ui`, `review`.

States: pending → running → reported → verified. Use blocked or failed when work cannot proceed.
Reported means the worker returned; verified means the coordinator checked its acceptance evidence.
Dependencies are satisfied only by verified tasks. Reject missing dependencies, duplicate IDs and
cycles before dispatch. Do not create a second feature_list.json: cook owns phase-level state.

## 3. Dispatch only ready work

Default to two simultaneous workers, bounded by the host's available slots; increase only for
independent tasks where the user or plan justifies the cost. Avoid recursive worker fan-out.

Read `references/worker-contract.md` before dispatching. Include task/attempt IDs, workspace/base,
exact skill path, scope, file ownership, inputs, check commands and expected result.

- Parallel readers can share a workspace. Keep each result artifact on its own path.
- Parallel writers need disjoint ownership. Shared-tree writers are allowed only when the host
  supports scoped work and shared outputs/builds will not collide; otherwise use verified isolated
  worktrees, or serialize. A worktree is not a security sandbox.
- Lockfiles, plan/state files and shared contracts have one owner. The coordinator owns orchestration.md.
- Scope authorization is inherited, never expanded. Workers do not publish, deploy, commit or push
  merely because they were dispatched. Honor already-granted authorization without asking again.

## 4. Supervise and integrate

Use native wait/events rather than busy polling. Record actual worker handles and a new attempt ID
for each retry. A question or blocker pauses only dependent work; continue unrelated ready tasks.
Reject stale or mismatched results; do not treat a result from an old attempt as current completion.

Inspect results and the actual diff before integrating. For worktrees, verify the base and returned
patch/commit, preserve user changes and integrate serially. Rerun checks on the integrated tree;
worker success alone is insufficient. See `references/worker-contract.md` for resume and failures.

Run `n-code-review` over the integrated change when appropriate, with a separate reviewer for high-risk
work if the host supports one. Apply `../../references/review-rubric.md`. Fix confirmed blockers,
rerun affected checks and mark tasks verified only with evidence.

## 5. Deliver or resume

Report outcomes, task states, integrated files, exact verification and unresolved blockers.
Leave a `n-handoff` if stopping mid-run. On resume, reconcile recorded handles with live workers,
the actual workspace and evidence before dispatching. Never restart a possibly active writer blindly.

If the user specifically requests **Orca workers**, use the installed official Orca skill and its
version-matched live guide. Do not impersonate Orca's Runs, inboxes or completion protocol with
local Markdown. Design research and differences: `references/design-notes.md`.
