# Research and design — 2026-12-13

## Sources inspected

- [Orca orchestration documentation](https://orca.dev/docs/cli/orchestration)
- [Orca skills registry](https://orca.dev/docs/cli/skills)
- Local installed Orca `orchestration/SKILL.md` discovery stub.
- Local AgentKit `ak-orchestrate/SKILL.md` for comparison of portability and operational cost.

Orca separates a coordinated run into tasks, dependencies and individual execution attempts.
Its completion protocol binds a result to the active dispatch. It also provides supervision,
messages, decision gates and worktree placement through its own runtime. These are useful design
ideas, but copying the commands would require Orca rather than produce a portable mini harness.

The registry explains why the public skill is a small loader: version-specific commands are
supplied by the installed executable. This collection follows the same principle of avoiding
hardcoded runtime command catalogs, using current host tools and capability discovery instead.

## Decisions for this collection

| Decision | Reason |
|---|---|
| One coordinator and existing skills | Reuse established plan, implementation, fix and review contracts |
| One Markdown task table per coordinated run | Resume without a database, YAML schema or new scheduler |
| Separate task state from worker attempts | Prevent a late result satisfying a retried task |
| Coordinator verifies completion | Worker reports are inputs, not acceptance evidence by themselves |
| Two workers by default; serial fallback | Bound coordination cost and support hosts without worker tools |
| Ownership before parallel writes | Reduce collisions; isolate or serialize when boundaries cannot hold |
| No model catalog or automatic cross-CLI launch | Avoid stale flags, hidden dependencies and permission changes |
| Native Orca requests stay with the official skill | Keep actual runtime behavior separate from our local protocol |

This is an original, smaller instruction workflow inspired by the concepts above, not an Orca
adapter or a copy of its executable guide. It does not implement runtime messaging, durable
scheduling, remote placement or crash recovery. Those require verified host capabilities.

## Review scenarios

- Small one-file task: direct owning skill, no run artifacts or workers.
- Independent API and UI changes: explicit ownership; parallel only when isolation is adequate.
- Shared lockfile or schema: one owner, dependent tasks wait for verified output.
- Worker returns success but tests fail: reported/failed, never verified or unblocked downstream.
- Old attempt returns after retry: result ignored as stale.
- Resume while an old writer may still be alive: inspect/cancel or block; no duplicate writer.
- No worker tools: same graph runs serially with that limitation disclosed.
- User pins an unavailable runtime: task blocked; no silent replacement.
