# Project design context: PRODUCT.md and DESIGN.md

A new session does not remember what the last one chose. Without a written record, screen five
drifts from screen one: a different button, a second accent, a new spacing scale. Two small files
at the project root are that record. Read them before building, write them after.

| File | Answers | Changes |
|---|---|---|
| `PRODUCT.md` | Who uses this, for what job, what it must never look like, which principles win a tie | Rarely: when the product or audience changes |
| `DESIGN.md` | Tokens (color, type, radius, spacing), component rules, do's and don'ts | Every time a project-wide visual decision is made |

They live at the project root, or under `docs/` or `.agents/context/` (match the name case-
insensitively). Commit them: they are reviewed like code and shared by every agent that works on
the repo.

## 1. Read (start of every UI task, even a small one)

- Read both files if they exist. What they say **wins over this skill's defaults**: the user already
  decided; do not re-advise or re-ask.
- If a file contradicts the running code (the file says 8px radius, every component uses 4px), the
  code is the truth: follow the code, correct the file, and say so in one line at handoff.
- Read at least one real style source as well (tokens file, global CSS, one representative
  component). The files summarise; the code is what you must match.

## 2. PRODUCT.md missing and you are building a UI surface

Run a short interview before writing it. Do not turn the one-line task into a finished
PRODUCT.md and ask for blanket approval.

- Two or three questions per round, then wait. Offer inferred answers as options, with the one you
  recommend first.
- Round 1: register (`product` or `brand`), users and the job they are doing, what success looks
  like. Round 2: personality in three words plus one or two named references and what exactly
  about them fits, anti-references, accessibility needs (WCAG level, reduced motion, colour
  blindness).
- Skip any question the repo already answers. Do not ask about colours, fonts or radii here; they
  belong in DESIGN.md.
- **Headless runs** (no one to ask): write the file from the brief, mark every inferred line
  `(assumed)`, and list those lines in Session Notes for the user to confirm.

```markdown
# Product

## Register
product

## Users
Warehouse staff on shared desktop PCs, checking stock between deliveries; often interrupted.

## Product purpose
Track products and stock movements so nobody sells what is not on the shelf. Success: a stock
count takes minutes, not an afternoon.

## Brand personality
Calm, exact, quick. Reference: Linear's dense lists (information first, no decoration).

## Anti-references
Colourful SaaS dashboards with hero metrics and gradient cards.

## Design principles
1. Data first: every pixel either shows data or helps act on it.
2. Familiar over clever: standard controls, standard placements.
3. Nothing destructive without undo or a confirm that names the item.

## Accessibility
WCAG 2.2 AA. Respect reduced motion. Never colour alone for stock status.
```

`Register` is a bare value: `product` (app, admin, dashboard, tool) or `brand` (landing,
marketing, campaign, portfolio). It picks the rule set in `SKILL.md` ("Register").

## 3. DESIGN.md missing

Decide by looking at the code first:

- **Scan mode** (code exists): extract, do not invent. Search CSS custom properties (`--color-*`,
  `--font-*`, `--space-*`, `--radius-*`, `--shadow-*`, `--ease-*`), the Tailwind theme, theme or
  tokens files, then the main Button, Input, Card, Table, Dialog, navigation components. Record
  only tokens the project really uses. Ask the user for the words that cannot be extracted: the
  one-phrase character of the system, colour names, how flat or layered it is.
- **Seed mode** (nothing built yet): ask five questions (colour strategy: Restrained, Committed,
  Full palette or Drenched; the theme as one physical-scene sentence, see `design-systems.md`;
  type direction; motion energy; one or two references), write a short file and put
  `<!-- SEED -->` on its first line. Re-run in scan mode once real tokens exist.

Format: YAML frontmatter for machine-readable tokens, then six sections in this order and with
these names, so other DESIGN.md-aware tools can parse it (the format follows Google Stitch's
DESIGN.md): `Overview`, `Colors`, `Typography`, `Elevation`, `Components`, `Do's and Don'ts`.
Fold layout, spacing and motion notes into those sections instead of adding new ones.

```markdown
---
name: Stock
description: Inventory for small shops
colors:
  primary: "oklch(0.55 0.14 255)"
  surface: "oklch(0.99 0.003 255)"
  ink: "oklch(0.22 0.02 255)"
  danger: "oklch(0.55 0.2 25)"
typography:
  body: { fontFamily: "Inter, system-ui, sans-serif", fontSize: "0.875rem", lineHeight: 1.5 }
  title: { fontFamily: "Inter, system-ui, sans-serif", fontSize: "1.25rem", fontWeight: 600 }
rounded: { sm: "4px", md: "8px" }
spacing: { xs: "4px", sm: "8px", md: "16px", lg: "24px" }
components:
  button-primary: { backgroundColor: "{colors.primary}", textColor: "{colors.surface}", rounded: "{rounded.sm}", height: "36px" }
---

## Overview
Quiet, dense, exact. Restrained colour: tinted neutrals, one blue accent for action and selection.

## Colors
Primary blue only on primary buttons, links, focus and the selected row. Danger only on
destructive actions and errors.

## Typography
One family (Inter). Fixed rem scale, ratio 1.2. Tabular numbers in tables.

## Elevation
Flat. Borders separate regions; shadow only on menus, dialogs and toasts.

## Components
Shared `Button`, `Select`, `Dialog`, `Table`, `Toast` in `src/components/`. Row actions: one inline
text button plus a `⋯` menu. Every control has default, hover, focus, active, disabled, loading,
error.

## Do's and Don'ts
Do: skeleton rows while loading; empty states that teach the next action.
Don't: native `<select>` popups, side-stripe borders, gradient text, z-index above the scale.
```

Never overwrite an existing DESIGN.md silently: show it and ask whether to refresh, merge or keep.

**A DESIGN.md written by `n-ui-ux`** (its own Vietnamese layout, first line mentions the skill) is
the same memory in another shape: keep that shape and add to it; do not write a second file.

## 4. Write back (end of every UI phase)

After the user has accepted the work (not while options are still being compared):

- New token, new shared component, or a project-wide rule the user gave ("all buttons fully
  rounded", "no purple"): add it to DESIGN.md, even when it overrides this skill.
- A decision about audience or principles: update PRODUCT.md.
- Edit in place. The files hold the current state; history is in git.
- Say one line at handoff: "Updated DESIGN.md: added `danger` token and the `Select` component."

Do not record borrowed product names, fake data, long reasoning, or rules this skill already
states.

---

Adapted from the `setup` and `spec` references of fk-skills (Apache-2.0, a fork of impeccable);
see the repository `NOTICE`.
