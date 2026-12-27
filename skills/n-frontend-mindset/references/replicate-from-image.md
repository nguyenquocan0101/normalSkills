# Rebuilding a screen from a screenshot, mockup or recording

When the user gives an image or a recording of the UI they want, the source is the contract: match
it, and let this skill's craft defaults yield wherever they disagree with it. Two things do not
yield: accessibility (contrast, accessible names, keyboard, focus) and the project's `DESIGN.md`
when the user asked to fit the source into an existing product. When the source breaks one of
those, build the accessible version and say what you changed and why.

## 1. Read the source before writing code

Open the image with the host's image reader (a file path or a pasted image both work). Write down,
in the plan or Session Notes:

- **Layout**: regions, grid and column widths, what is fixed and what scrolls, and the width the
  source was captured at.
- **Type**: the family (name a specific face, not Inter by reflex, and say when you are guessing),
  sizes as a scale, weights, line heights, letter spacing on labels. For Vietnamese text the face
  must carry the Vietnamese subset (`visual-design.md`, Vietnamese text).
- **Colour**: background, surfaces, text levels, borders, accent, status colours. Colours read by
  eye are estimates; when the image file exists, sample the brand and background colours from its
  pixels (any image tool or a short script).
- **Shape and depth**: the radius system, border or shadow, the spacing between related and
  unrelated elements.
- **States the image does not show**: hover, focus, open menus, empty, loading, error. List them and
  design them in the same language, or ask.

Turn these into tokens first (the `DESIGN.md` token block, or CSS variables), then build from the
tokens. A value that does not trace to a token is a guess.

## 2. Build at the source's width first

Check at the width the source was captured at before adapting to other widths. Use real content of
the same length as the source; lorem ipsum hides wrapping differences.

## 3. Compare side by side, then list the differences

Screenshot the build at the same viewport size and zoom as the source, open both images, and compare
region by region: alignment, spacing, type size and weight, colour, radius, icon size, line breaks.
Write the differences down and fix them; repeat until what is left is deliberate (accessibility,
missing assets, the user's own instruction). Report that list to the user instead of "matches the
design".

## 4. Then the widths the source does not show

A desktop screenshot says nothing about 375px or 768px. Adapt in the source's language (same tokens,
same components), then verify every width as SKILL.md requires.

## Recordings

Extract frames at the key moments (with ffmpeg installed: `ffmpeg -i in.mp4 -vf fps=4
frames/%03d.png`, into an existing `frames/` folder) and read them like screenshots. From
consecutive frames note what moves, what triggers it, and its duration and easing as best you can
tell. Rebuild the motion with the timing rules in `motion-interaction.md`, with a reduced-motion
alternative.

## Describe only

When the user wants a written spec instead of code ("describe this for the dev team"), deliver the
step 1 notes as a document: tokens, layout, components and states, every guessed value marked as a
guess.

## Assets

Use the real assets when the user provides them. Otherwise put a labelled placeholder of the right
size and say so; never redraw a logo or a photo with CSS or hand-made SVG.
