# Icons and action buttons

Rules for choosing between text, icon + text and icon-only, for action rows in tables and lists,
and for the accessibility of each. Sources are listed at the end; where they disagree, the
difference is noted.

## 1. Text is the default; icons have to earn their place

- Most icons are ambiguous. Only a handful are close to universal (home, print, search with a
  magnifying glass); even common ones (heart, star, clock, hamburger) mean different things in
  different products. An icon nobody understands is a wasted feature. (NN/g, Icon Usability)
- Research cited by Carbon (Wiedenbeck, 1999) found that users learn what an action means more
  reliably from text alone than from an icon alone.
- Five-second rule: if you need more than five seconds to think of an icon for an action, no icon
  will communicate it. Use the word. (NN/g)
- Labels must be visible all the time. A label that appears only on hover costs an extra
  interaction and does not exist on touch screens. (NN/g)

## 2. The three forms of an action button

| Form | Use it when | Do not |
|---|---|---|
| **Text only** | The default for row actions, secondary actions, domain verbs (`Nhập / xuất`, `Lịch sử`), anything without a standard icon | — |
| **Icon + text** | Sparingly, to draw attention to a primary or page-level action (`+ Thêm sản phẩm`) or for a universal action (add, download, open in new tab) | Add icons to every button because one has an icon. In a group, give all buttons an icon or none (Carbon) |
| **Icon only** | The icon is standard and recognisable without a label, **and** space is genuinely short with several actions (toolbar, dense table row) (Carbon) | Use it for destructive actions: a danger action keeps a visible text label (Carbon) |

Icon + text on every button of every row repeats the same meaning twice, widens the row, and is
the usual reason buttons wrap into two-line blocks at tablet widths. Pick one form per group.

## 3. Row actions in tables and lists

- **Three or more actions per row: put them in an overflow menu (`⋯`)** whose items are text
  labels. With fewer than three, keep them inline as buttons so they stay one click away and
  visible at a glance. (Carbon data table, "Inline actions")
- Keep the overflow trigger visible on every row by default; showing it only on hover is allowed
  for density, but touch devices must always show it. (Carbon)
- The most frequent action may stay inline next to the `⋯` trigger (as a text button, or an
  icon-only button if its icon is standard).
- Destructive actions (`Xóa`) go in the menu or as a labelled button, never as a bare icon, and
  still confirm or offer undo.
- When rows can be selected, a batch action bar replaces per-row repetition for bulk work, and the
  row actions are disabled while batch mode is active. (Carbon)

Example for an inventory table with four actions (`Nhập / xuất`, `Lịch sử`, `Sửa`, `Xóa`):
`[Nhập / xuất]  [⋯]` with the menu holding `Lịch sử`, `Sửa`, `Xóa` (the last in danger colour).

## 4. Icon-only buttons: every one of these

- An accessible name that describes the action (`aria-label="Sửa sản phẩm"`), not the picture
  (`"bút chì"`). (Material 3)
- A tooltip with that same text, shown on mouse hover **and** keyboard focus, regardless of how
  well known the icon is. (Carbon; Material 3 on web; NN/g)
- Icon contrast of at least 3:1 against its background (WCAG 1.4.11 Non-text Contrast, AA;
  Material 3).
- A target of at least 24×24 CSS px (WCAG 2.5.8, AA); aim for 44–48px (Material 3 uses 48dp) and
  do not shrink it by default for density.
- Reachable with Tab, activated with Enter or Space. (Material 3)
- The same icon means the same action everywhere in the product.

## 5. Buttons with a visible label

- Do not add a tooltip that repeats the label; it is redundant noise. (NN/g, Tooltip Guidelines)
- An icon beside a label is decorative: `aria-hidden="true"` on the icon so screen readers do not
  read it twice (WCAG 1.1.1).
- If you add `aria-label` for context, it must **contain the visible text, ideally at the start**
  (WCAG 2.5.3 Label in Name, level A). Speech-input users say what they see. Visible `Nhập / xuất`
  with `aria-label="Nhập hoặc xuất kho cho Bánh quy"` fails; `aria-label="Nhập / xuất: Bánh quy"`
  passes. Prefer keeping the visible text as the name and adding context through
  `aria-describedby` or visually hidden text after it.
- Icon size 16px in standard buttons (20px in large ones), same colour as the label, 8px gap,
  icon and label on one line (`inline-flex`, `white-space: nowrap`). (Carbon)
- Icon position follows the design system and is the same everywhere. Systems differ: Carbon puts
  the icon after the label; Material and most others put it before. Do not mix.

## 6. Tooltips are not a substitute for labels

- Nothing needed to complete the task lives only in a tooltip; it disappears. (NN/g)
- Tooltips are used consistently: every icon-only button has one, not only some. (NN/g)
- On touch there is no hover: icon-only actions need the overflow menu or visible labels on small
  screens.

## 7. Check before shipping

- Count actions per row: three or more means an overflow menu.
- Look at each button group: all icons or none, no icon repeating its label's meaning on every
  button.
- Every icon-only button: name, tooltip (hover and focus), 3:1 contrast, target ≥24px.
- Every labelled button with `aria-label`: the visible text is inside the name.
- Screenshot the row at 375, 768, 1024 and ≥1280px: no button wraps into two lines.

## Sources

- Nielsen Norman Group, *Icon Usability* (Harley, 2014, updated 2024):
  https://www.nngroup.com/articles/icon-usability/
- Nielsen Norman Group, *Tooltip Guidelines* (Kendrick, 2019, updated 2024):
  https://www.nngroup.com/articles/tooltip-guidelines/
- IBM Carbon Design System, *Button* usage (button with icon, icon-only buttons, tooltips, danger
  buttons): https://carbondesignsystem.com/components/button/usage/
- IBM Carbon Design System, *Data table* usage (inline actions, overflow menu, batch actions):
  https://carbondesignsystem.com/components/data-table/usage/
- Material Design 3, *Icon buttons — Accessibility*:
  https://m3.material.io/components/icon-buttons/accessibility
- W3C, WCAG 2.2 Understanding: 2.5.3 Label in Name, 1.4.11 Non-text Contrast, 2.5.8 Target Size
  (Minimum): https://www.w3.org/WAI/WCAG22/Understanding/
