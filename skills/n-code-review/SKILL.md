---
name: n-code-review
description: "Review a diff, commit, pull request or scoped code path for concrete defects and requirement gaps. Use when explicitly asked to review code or assess a proposed change. Returns evidence-backed findings; does not implement fixes, commit or publish review comments."
---

# n-code-review — Findings Before Approval

## Resolve the target

Use the diff, commit, PR or file scope supplied by the user. Otherwise review staged and
unstaged tracked changes with git diff, including the staged diff. Mention relevant untracked
files separately and read them only when in scope. If there is no change or code scope, ask for
the target instead of silently auditing the whole repository.

For a PR, prefer an available connector or authenticated CLI; retrieve the actual diff and base.
Do not post comments or a verdict to an external service unless explicitly requested.

## Review

Read `../../references/review-rubric.md` for severity and continuation gates. Read changed code,
surrounding callers and relevant tests; a diff description is not evidence of behavior.

1. If requirements or a plan exist, check missing behavior, acceptance criteria and unjustified extras.
2. Examine concrete correctness, security and regression paths. Trace callers when interfaces change.
3. Report maintainability issues only with a concrete cost. Skip taste-only changes unless asked.
4. Run focused, non-destructive checks when useful. State what ran and what remains unverified.
   Do not install dependencies, rewrite tests or modify source just to complete a review.

Return findings ordered by severity: location, triggering input/condition, consequence, evidence
and suggested correction. Separate uncertainty from confirmed defects. Use BLOCK, WARNING or
APPROVED according to the shared rubric, with no numeric score. A clean review means no actionable
findings in the inspected scope; it is not proof that every behavior is correct.

Keep the review read-only. If the user subsequently asks for fixes, pass findings to `n-fix` or
the active `n-cook` workflow; do not restart planning for a small correction.
