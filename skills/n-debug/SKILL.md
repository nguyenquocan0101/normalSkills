---
name: n-debug
description: "Investigate a problem to its proven root cause without changing code yet: system-level incidents, CI/CD pipeline failures, log analysis, performance regressions, test pollution. Produces a diagnosis; hand the fix to `n-fix`."
license: "MIT for the parts from obra/superpowers; see Attribution"
---

# n-debug — Root-Cause Investigation

Find the root cause, prove it with evidence, and report it. This skill diagnoses; it does not edit
code. When the cause is proven, hand it to `n-fix`, which owns the fix, the regression test and the review.

**No fix proposal without a proven root cause.** Random fixes waste time and create new bugs.

## Pick the technique

| Situation | Load |
|---|---|
| A bug or failing test of unknown cause | `references/systematic-debugging.md` (4 phases: investigate → pattern → hypothesis → fix plan) |
| The error surfaces deep in a call stack | `references/root-cause-tracing.md` — trace backward to the original trigger |
| A test passes alone but fails in the suite, or leaves files behind | `scripts/find-polluter.sh` (usage in `scripts/find-polluter.test.md`) |
| Server incident, multi-component failure | `references/investigation-methodology.md` (assess → collect → analyse → root cause → solution) |
| CI/CD pipeline or deployment failure | `references/log-and-ci-analysis.md` (uses the `gh` CLI for GitHub Actions logs) |
| Slow endpoint, slow query, memory or CPU growth | `references/performance-diagnostics.md` |
| Cause found; the fix needs guards at several layers | `references/defense-in-depth.md` |
| Writing up the investigation | `references/reporting-standards.md` |
| About to state the diagnosis as fact | `references/verification.md` |

## Working rules

- Reproduce first. Capture the exact symptom, the command that shows it, expected vs actual.
- Keep a list of rival hypotheses and rule each out with evidence before naming a root cause.
- Change one variable at a time when testing a hypothesis, and put back anything you changed.
- Name the root cause as a defect with `file:line` or a concrete condition, not a symptom.
- Say why it shows up now: the commit, data shape, dependency or environment change that exposed it.
- List the blast radius: other callers or sites that share the cause.
- Where a reference says to implement or apply a fix, write it into the Fix plan instead; `n-fix` applies it.
- After three failed hypotheses, stop and tell the user. The problem may be in the architecture or the scope, not the code.

Stop and go back to the evidence if you catch yourself thinking "quick fix for now", "just try X",
"it's probably X", or "seems fixed".

## Output

```text
Root cause:   <defect, file:line or condition>
Evidence:     <commands run and what their output showed>
Ruled out:    <rival hypotheses and why>
Why now:      <what exposed it>
Blast radius: <other affected sites, or none>
Fix plan:     <smallest change at the source, and how to verify it> → hand to `n-fix`
```

## Attribution

`systematic-debugging.md`, `root-cause-tracing.md`, `defense-in-depth.md` and `find-polluter.sh` are
edited copies of the systematic-debugging skill from [obra/superpowers](https://github.com/obra/superpowers)
(MIT). The rest is adapted from AgentKit `ak-debug`.
