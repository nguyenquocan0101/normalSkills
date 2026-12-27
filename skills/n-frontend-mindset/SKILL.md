---
name: n-frontend-mindset
description: "Build and review production frontend UI — app screens, dashboards, data tables, forms, components, empty states — covering visual design, the eight interaction states, UX copy, responsive behaviour, Core Web Vitals and accessibility. Use when implementing or reviewing product interface work, rebuilding a screen from a screenshot, mockup or recording, when spacing/type/color feel off or generic, or when checking contrast, keyboard access, responsiveness or animation quality. For a marketing landing page, portfolio or campaign site use n-design-taste-frontend; for a specifically restrained editorial monochrome look use n-minimalist-ui."
license: "Apache-2.0; see LICENSE.txt and NOTICE"
---

# Frontend Development Skill

## References

| File | Covers |
|------|--------|
| `references/visual-design.md` | Color (OKLCH, contrast, palettes), typography (scale, pairing, loading), layout/spacing (grid systems, hierarchy) |
| `references/motion-interaction.md` | Animation timing/easing, the 8 interactive states, focus rings, modals, dropdowns, keyboard nav, advanced techniques (View Transitions, scroll-driven animation, virtual scrolling) |
| `references/copy.md` | Error messages, button labels, empty states, confirmation dialogs, terminology consistency |
| `references/responsive-performance.md` | Breakpoints, touch targets, responsive images, Core Web Vitals, rendering performance |
| `references/review-checklist.md` | Design-system drift, absolute bans, AI-slop test, Nielsen heuristics scoring, cognitive load, severity tagging, final polish checklist |
| `references/design-systems.md` | Brand vs. product register, font selection, imagery, color strategy, token hierarchy, dark mode |
| `references/production-hardening.md` | Extreme inputs, text overflow, i18n/RTL, error handling by status code, edge cases, graceful degradation |
| `references/icons-and-actions.md` | Text vs icon + text vs icon-only, row actions and overflow menus, icon-button accessibility (WCAG 2.5.3, 1.4.11, 2.5.8), with sources |
| `references/replicate-from-image.md` | Rebuilding a screen from a screenshot, mockup or screen recording: read the source, tokens first, compare side by side, list the differences |
| `references/project-context.md` | `PRODUCT.md` and `DESIGN.md`: when to read them, the short interview, scan vs seed mode, templates, writing decisions back |
| `scripts/ui-lint.mjs` | Deterministic check of HTML/CSS/JSX/Vue/Svelte for the bans and accessibility rules below; no dependencies |

## Project design context: read first, write last

1. **Before any UI work**, read `PRODUCT.md` and `DESIGN.md` at the project root (or `docs/`,
   `.agents/context/`) and one real style source (tokens, global CSS, a representative component).
   What they record wins over this skill's defaults; if they contradict the code, the code wins and
   you fix the file.
2. **Missing on a new surface**: create them as `references/project-context.md` describes: a short
   interview for PRODUCT.md (headless: write from the brief, mark lines `(assumed)`), scan or seed
   mode for DESIGN.md. Never invent tokens the code does not use.
3. **After the work is accepted**, add new tokens, shared components and project-wide user rules to
   DESIGN.md, edit in place, and say so in one line.

## Verify with the linter before review

Run `node <this skill's folder>/scripts/ui-lint.mjs <src folders>` (add `--json` for machine output)
on the files you changed. Fix every `error`; fix or justify each `warn` in Session Notes. It catches
what eyes miss (side stripes, gradient text, z-index 9999, bounce easing, missing reduced-motion,
icon-only buttons without a name, `aria-label` that drops the visible text, native `<select>`,
zoom-blocking viewport). It does not replace looking at screenshots at every width.

## Register: pick one before designing

| | Brand (marketing, landing pages, campaigns) | Product (app UI, dashboards, tools) |
|---|---|---|
| Slop test | "Would someone say AI made this?" | "Would a Linear/Stripe/Notion user trust this without pausing?" |
| Color | Committed/Full palette/Drenched allowed | Restrained — accent reserved for action/state only |
| Type scale | Fluid `clamp()`, ratio ≥1.25 | Fixed `rem`, ratio 1.125–1.2 |
| Motion | One rehearsed hero moment | 150–250ms, state-only, no page-load choreography |
| Failure mode | Generic / safe / forgettable | Strangeness without purpose, broken familiarity |

See `references/design-systems.md` for the full breakdown.

## Quick Decision Guide

| Need | Choose |
|------|--------|
| Color space | OKLCH, not HSL — perceptually uniform lightness |
| Body text below 4.5:1 contrast | Bump toward ink end of the ramp, never ship as-is |
| 1D layout (rows, nav, button groups) | Flexbox |
| 2D layout (page structure, dashboards) | Grid |
| Responsive grid, no breakpoints | `repeat(auto-fit, minmax(280px, 1fr))` |
| Dropdown inside `overflow: hidden` | `position: fixed`, native `<dialog>`/popover, or a portal — never `position: absolute` in the clipped container |
| Easing curve | `ease-out-quart/quint/expo` — never bounce/elastic |
| Destructive action | Undo toast, not a confirm dialog — confirm only when truly irreversible |
| Button label | Verb + object ("Save changes"), never "OK"/"Submit"/"Yes" |

## Absolute bans (any register)

Match-and-refuse — if about to write one of these, rewrite with different structure:

- **Side-stripe borders** (`border-left/right` >1px as a colored accent). Use full borders, tints, or leading icons instead.
- **Gradient text** (`background-clip: text` + gradient). Use a solid color; emphasize via weight/size.
- **Glassmorphism as default** decoration.
- **The hero-metric template** (big number + label + gradient accent) as a default, not a real-data display.
- **Identical card grids** (icon + heading + text, repeated endlessly).
- **Tiny uppercase tracked eyebrows** above every section.
- **Numbered section markers** (01/02/03) as default scaffolding when there's no real sequence.
- **Text overflowing its container** — test heading copy at every breakpoint.
- **Light gray body text "for elegance"** — the single biggest AI-design readability failure.

Full anti-pattern checklist and severity tagging: `references/review-checklist.md`.

## Code structure

Structure the frontend as components, whatever the stack. A screen that works but lives in one
thousand-line file is unfinished.

- **One component per file**, named for what it renders (`product-table`, `stock-dialog`,
  `pagination`). It takes data and callbacks in and returns DOM or markup out; it does not fetch.
- **Separate the layers**: an API client (one place that calls `fetch` and maps errors), state
  (what the screen holds), components (render) and one entry file that wires them together.
- **Shared pieces get their own files**: buttons, dialogs, toasts, empty/loading/error panels and
  formatters are built once and reused, not copied per screen.
- **Use the stack the user asked for**, with its own component model. With **React**:
  - one function component per `.jsx`/`.tsx` file, PascalCase (`ProductTable.tsx`); props in,
    callbacks out; no class components;
  - `src/api/` holds the client; data loading lives in custom hooks (`useProducts`) or the
    project's query library, never inside presentational components;
  - `src/components/` for shared UI (`Button`, `Select`, `Dialog`, `Toast`),
    `src/features/<name>/` for a screen's components and hooks; state stays as low as it can
    and is lifted only when two siblings need it;
  - Vue, Svelte and others: the same split with their single-file components and composables.
- **No framework and no bundler**: native ES modules, `<script type="module">` plus
  `import`/`export`, which every current browser loads without a build step.
- **Stack not stated and it matters** (a framework, a component library, a CSS approach): ask the
  user before building, offering a recommended option. Do not silently pick vanilla JS for a
  product UI that will grow.
- **Split when a file passes ~300 lines** or handles two concerns; one long `app.js` with section
  comments is not a component split.

## When a choice is hard, ask

Several calls below depend on product intent, not on a rule: native control or custom component,
icon-only or labeled, which stack or component library. When the right answer is not clear from
the request, the repository or these rules, ask the user one short question with a recommended
option and the trade-off. In a run where nobody can answer, take the recommended option and record
the decision and the reason in Session Notes, so the user can overturn it.

## Form controls: the native-popup gap

A native `<select>` looks styled while closed, but its open list is drawn by the OS or browser:
system font, white panel, OS-blue highlight. CSS cannot reach it, and a screenshot of the closed
page never shows it. Native date/time pickers, checkboxes and radios have the same gap.

- **Build a shared `Select` component** (button + listbox styled with the design tokens) and use it
  for every dropdown: filters, sort, forms. Follow the ARIA listbox pattern: `aria-haspopup`,
  `aria-expanded`, `role="listbox"`/`option`, `aria-selected`; arrow keys, Home/End, Enter/Space,
  Esc, type-ahead; focus returns to the button on close; outside click closes; the list is not
  clipped (see `references/motion-interaction.md`). Keep the value in a hidden input when a form
  submits it.
- **Checkbox and radio**: keep the native input for semantics and keyboard, and style it with
  `appearance: none` plus tokens; **date/time**: a styled picker component, or a text input with a
  clear format when a picker is not worth it.
- **A native control is a decision, not a default**: allowed when the platform look is wanted
  (e.g. mobile-first forms) — say so in Session Notes. `appearance: base-select` customises the
  native list in browsers that support it; use it as an enhancement over a component, never as
  the only styling.
- **Verify open states and every width**: screenshot each dropdown, dialog, date picker and toast
  while open, not only the resting page, at 375px, 768px, 1024px and a wide desktop (≥1280px).
  Tables, toolbars and button rows break at the middle widths, which 375px and desktop never show.
  At each width also check that `document.documentElement.scrollWidth <= innerWidth` (browser console
  or Playwright): a page that scrolls sideways by 30px looks fine in a screenshot.

## Data tables, filters and status

- **Tables at narrow widths**: where the columns no longer fit (check 768px and 375px), either turn
  each row into a card (the item's name as its title, then label–value pairs in the same order and
  alignment on every card, actions last) or keep only the 2–3 columns that matter, scrolling inside
  the table's own container with the first column sticky. The page itself never scrolls sideways,
  and codes like SKUs never wrap mid-token.
- **Every filter and search box has a visible label** ("Danh mục", "Sắp xếp"). A placeholder or a
  first option such as "Tất cả danh mục" is not a label: it disappears once a value is chosen
  (WCAG 1.3.1, 3.3.2).
- **Status is never colour alone**: a low-stock badge reads "0 · Sắp hết", not an amber "0"
  (WCAG 1.4.1). The colour supports the words.

## Icons or text labels

Text is the default; an icon has to earn its place. Most icons are ambiguous, and labels must stay
visible (hover-only labels do not exist on touch). Full rules and sources:
`references/icons-and-actions.md`.

| Form | Use when |
|---|---|
| **Text only** | Default for row and secondary actions and domain verbs (`Nhập / xuất`, `Lịch sử`) |
| **Icon + text** | Sparingly: a primary or page-level action (`+ Thêm sản phẩm`) or a universal action. In a button group give every button an icon or none |
| **Icon only** | The icon is standard **and** space is short with several actions (toolbar, dense row). Never for a destructive action |

- **Never put icon + text on every button of a row**: the icon repeats the label, widens the row
  and makes buttons wrap. Pick one form per group.
- **Three or more actions per row go into an overflow menu `⋯`** with text items; keep at most the
  most frequent one inline. `Nhập / xuất`, `Lịch sử`, `Sửa`, `Xóa` →
  `[Nhập / xuất] [⋯]`, the menu holding `Lịch sử`, `Sửa`, `Xóa` (danger colour, still confirms).
- **Icon-only buttons** need an `aria-label` naming the action, a tooltip with that text on hover
  **and** focus, 3:1 icon contrast and a target ≥24px (aim for 44–48px).
- **Labelled buttons**: no tooltip repeating the label; the icon is `aria-hidden`; an
  `aria-label`, if any, must contain the visible text (WCAG 2.5.3): visible `Nhập / xuất` with
  `aria-label="Nhập hoặc xuất kho cho …"` fails.
- Icon and label sit on one line (`inline-flex`, `white-space: nowrap`), 16px icon, same colour,
  one icon set (SVG, not emoji), same icon for the same action everywhere, same icon position
  across the product.

## Defaults

- Verify contrast before shipping: body ≥4.5:1, large text ≥3:1 — placeholders get the same bar as body text
- Every interactive element needs all 8 states designed (default/hover/focus/active/disabled/loading/error/success) — keyboard users never see hover
- `:focus-visible`, never bare `outline: none`
- Every animation has a `prefers-reduced-motion` alternative
- Cap body line length 65–75ch; never animate layout-driving properties (`width`, `height`, `top`, `left`, margin) casually
- Touch targets ≥44×44px even when the visual element is smaller
- Measure performance before optimizing — don't fix what isn't slow

---

## Host compatibility

Subagent, hook and task-list names in this workflow map differently per host — see
`../../references/host-compatibility.md` for the table (Antigravity, Claude Code, Codex, plain
CLI) and `../../agents/` for the subagent definitions. If something referenced here isn't
available, do the equivalent step inline, keep the same artifacts and verification gates, and say
in one line which fallback you used. Skipping a gate silently is the only unacceptable fallback.
