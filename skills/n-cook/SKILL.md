---
name: n-cook
description: "Implement a feature or an existing plan, verify the result and review the diff. Use when explicitly asked to cook or implement a plan. Modes: --fast (focused checks, self-review), --hard (full verification and human approval), --parallel (exclusive phase ownership, combined verification). Add --tdd for failing tests before implementation."
---

# n-cook — Implement, Verify, Review

## Step 0 — Resolve the work

Use the supplied plan path or the active plan from this conversation. Otherwise inspect `plans/`
and use a single clearly relevant plan; ask only when several candidates are plausible.
No plan is required for a small, clear request: implement directly with the same verification
rules, without generating tracking files. Ask only for information that changes implementation.

Read adjacent `spec.md`, phase files and Session Notes when present. Confirm remaining work
against the code and recorded evidence before resuming.

## Step 1 — Choose verification depth

| Mode | Verification | Review |
|---|---|---|
| Standard (default) | Relevant tests and build/type checks; full suite when practical | Review the completed diff |
| `--fast` | Smallest meaningful check of the changed behavior | Self-review; no separate reviewer |
| `--hard` | Relevant checks plus full available suite; report environment blockers | Review, then human approval before finalization |
| `--parallel` | Exclusive file ownership per phase; combined checks after integration | Review the integrated diff |

An explicit user mode wins. Otherwise `Risk: high-risk` in the plan selects `--hard`; other tiers
select Standard. Planning mode does not choose implementation verification depth. `--fast` still
requires evidence. If selected for high-risk work, state the reduced coverage before proceeding.

`--tdd` composes with every mode: before implementation, write a failing test from acceptance
criteria or CRITICAL/HIGH anchors in adjacent `scenarios.md`, and confirm the expected failure.

Report the plan (or direct request), risk, mode and next phase in a few lines.

## Step 2 — Implement and verify each phase

1. Read requirements, dependencies and acceptance criteria. With `--parallel`, confirm exclusive
   file ownership; the orchestrator alone writes shared plan/state files and integrates results.
2. When tracking exists, use only `feature_list.json` **beside the selected plan.md**. Derive the
   phase ID from its filename without `.md`. Require a unique matching entry; malformed JSON or
   missing/duplicate IDs disable tracking for that phase with a warning, not implementation.
   Set the entry `active`. Contract and legacy handling: `../../references/artifact-layout.md`.
3. Load the domain skill for this phase **before writing its code**. Use the phase's `Skills:` line
   when the plan has one; otherwise pick from the table by the files the phase touches. Read that
   skill's `SKILL.md` completely and follow it for this phase; a phase that spans two rows loads
   both. Record the skills used in Session Notes. If a skill is not installed, say so and continue.

   | The phase builds or changes | Load |
   |---|---|
   | In-app UI: screens, dashboards, tables, forms, components | `n-frontend-mindset` |
   | Marketing UI: landing page, portfolio, pricing page | `n-design-taste-frontend` |
   | HTTP API, services, auth, caching | `n-backend-development` |
   | Schema, queries, indexes, migrations | `n-databases` |
   | Browser, E2E, accessibility or load tests | `n-web-testing` |
   | Secrets, auth flows, untrusted input handling | `n-security` (review pass) |

   Plan and process skills (`n-plan`, `n-cook`) say how to work; these say what good looks like in
   the domain. Skipping them is how a UI gets built with no UI guidance.
   A UI phase also reads the project's `PRODUCT.md` and `DESIGN.md` first, creates them when they
   are missing, runs that skill's `scripts/ui-lint.mjs` on the changed files before calling the
   phase done, and writes new tokens and shared components back to `DESIGN.md` after acceptance
   (`n-frontend-mindset`, "Project design context").
4. Implement the smallest change satisfying the request and repository conventions. Preserve
   existing user changes, including untracked files.
5. Run relevant checks. Add meaningful tests for changed behavior and regressions with the existing
   runner, and keep them with the change. Do not create a keep/discard ledger, delete pre-existing
   tests, or weaken assertions to obtain a pass.
6. Record `passing` only after all phase acceptance criteria have evidence. If checks cannot run
   or criteria remain unverified, leave the phase incomplete and report the blocker. Fast mode can
   record `passing` when its criteria were checked; label broader checks as not run.
7. Update phase checkboxes and Session Notes. Continue authorized phases without routine confirmation.
   Pause for a new decision, changed scope, an unverifiable criterion or an unexpected blocker.

Keep Session Notes short: current phase/status, decisions with reasons, check commands/results,
blockers and exact next action. Preserve earlier decisions still needed to resume.

Delegate to `tester` or `debugger` when a separate context is worthwhile; otherwise run their briefs
inline from `../../agents/`. Change approach based on failure evidence. After three unsuccessful
remediation attempts, report the blocker and attempts instead of looping.

## Step 3 — Integrated verification

Run checks appropriate to the completed change: build/type checks when available, relevant tests,
and the full suite for `--hard` or when cross-module changes warrant it. In `--parallel`, verify
again after integration: individual green phases do not prove the combined result.

If `.skills/simplify-trigger.json` exists at the project root, make one focused simplification
pass over its listed files within the current scope, then rerun affected checks. Delete the
trigger after processing it. Without a hook, skip this step; see `../../hooks/README.md`.

Report exact commands/results and anything not checked. Never describe failing or unavailable
checks as passing. Update phase state if integrated verification invalidates earlier evidence.

## Step 4 — Review

Standard, `--hard` and `--parallel`: spawn **`code-reviewer`** with the actual diff, requirements
and verification evidence. Without subagent support, run its brief inline and state the limitation.
`--fast`: self-review using the same criteria.

Check spec compliance first: missing requirements, acceptance criteria and unjustified extras.
Then check correctness, security, regressions and maintainability. Follow
`../../references/review-rubric.md`: evidence-backed findings, no numeric score.

Resolve confirmed CRITICAL/HIGH findings and missing requirements, rerun affected checks and
review the fix. Report lower-severity findings with their disposition. `--hard` waits for human
approval of the verified, reviewed result; other modes continue when no blockers remain.

## Step 5 — Finalize

The main agent owns this checklist; management agents are optional for substantial work.

- Sync plan status and phase state with evidence. Flag entries still `active`.
- Update docs only when public behavior, usage or a contract changed.
- Recap outcome, important changes, verification, limitations and next steps. Use `n-sumup` when a
  fuller recap is requested.
- Commit or push only when authorized by the user. Use the `git-manager` brief when requested;
  implementation alone does not authorize a commit or push.

## Host compatibility

Use `../../references/host-compatibility.md` for host mappings. Role definitions live in
`../../agents/`; unavailable roles run inline. Preserve verification and report limitations.
