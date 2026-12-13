# Review rubric — findings and evidence

`cook` and `fix` use the same review criteria. Review the actual diff and surrounding code against
requested behavior and verification evidence. Do not assign a numeric score.

## Requirements first

When a spec or plan exists, check every acceptance criterion against the implementation. Report
missing requirements and unjustified extras with file/line evidence. Missing required behavior
blocks completion; extras are findings when they add unrequested scope or risk.

## Severity

| Level | Meaning | Example |
|---|---|---|
| `CRITICAL` | Security exposure, data loss, broken primary path | Auth bypass; destructive migration; SQL injection |
| `HIGH` | Concrete failure under a foreseeable condition | Race on shared state; unhandled error breaking a supported flow |
| `MEDIUM` | Local maintainability or coverage gap with a concrete cost | Duplicated nontrivial logic; missing boundary test |
| `LOW` | Optional polish | Comment wording; minor ordering |

Each finding needs a location, triggering condition, consequence and suggested correction.
Separate confirmed defects from uncertainty; identify missing evidence rather than inventing findings.

## Verdict and continuation

- **BLOCK**: unresolved CRITICAL/HIGH finding, missing requirement, or failed required verification.
- **WARNING**: no blockers; lower-severity findings remain, with explicit dispositions.
- **APPROVED**: no actionable findings remain and required verification has evidence.

Standard mode may continue with APPROVED or WARNING when no blockers remain. `--hard` also
requires human approval of the concrete result. `cook --fast` uses self-review and focused checks;
`fix --fast` skips separate review but reruns the failing command. Name skipped coverage.

Fix/re-review at most three times, changing approach based on new evidence. If still blocked,
report the exact failure, attempts and smallest missing input. Do not weaken requirements or tests.
