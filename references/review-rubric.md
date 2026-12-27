# Review rubric — findings and evidence

`n-cook` and `n-fix` use the same review criteria. Review the actual diff and surrounding code against
requested behavior and verification evidence. Do not assign a numeric score.

## Requirements first

When a spec or plan exists, check every acceptance criterion against the implementation. Report
missing requirements and unjustified extras with file/line evidence. Missing required behavior
blocks completion; extras are findings when they add unrequested scope or risk.

## Code structure and UI controls

Check that new code is split where its stack expects it and that its controls follow the frontend
rules, not only that it works. Flag as `MEDIUM` unless marked otherwise:
- a UI built as one long file (a single `app.js` or page component handling several screens),
  instead of components in their own files with API calls, state and rendering kept apart;
- any new file past ~300 lines, or one that mixes unrelated concerns (data access, business rules
  and HTTP handling in one place; fetching inside presentational components);
- the same nontrivial markup or logic copied across screens instead of a shared component or helper.
- a native control whose browser-drawn part shows in the UI and clashes with the design system:
  an open `<select>` list, a date picker, an unstyled checkbox or radio (use a shared component,
  or record why the native look was chosen). A custom control that lacks keyboard support,
  focus return or ARIA roles is `HIGH`: it breaks a supported flow for keyboard users.
- an icon-only button whose icon is not standard (history, import/export, domain actions), that
  is destructive, or that has no tooltip on hover and focus; an icon-only button with no
  accessible name is `HIGH`.
- three or more actions shown inline on one row instead of a `⋯` overflow menu; icon + text on
  every button of a row or group; a button whose icon and label wrap onto separate lines, or a
  row/toolbar that wraps at 768px or 1024px (check those widths, not only 375px and desktop).
- an `aria-label` that does not contain the button's visible text (WCAG 2.5.3 Label in Name,
  level A) is `HIGH`: speech-input users cannot activate it by saying what they see.

For frontend changes, run `n-frontend-mindset/scripts/ui-lint.mjs` on the changed files and treat
each `error` as at least `MEDIUM` (WCAG failures `HIGH`); quote its output as evidence.

Name the split you expect (files and what moves where). The frontend rules are in
`n-frontend-mindset` ("Code structure", "Form controls", "Icons or text labels" and `references/icons-and-actions.md`); the backend layering is in `n-backend-development`.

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
