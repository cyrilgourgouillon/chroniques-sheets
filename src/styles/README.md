# Stylesheet structure

`../../style.css` is the CSS entry point and its import order defines the cascade.

- `src/styles/foundations/` contains font faces, tokens, themes, and global resets.
- `src/styles/controls.css` holds the few buttons, hints and keys that every part shares.
- `src/shared/ui/blocks/` styles the pale blocks of the sheet and their cards, `src/shared/ui/common/` the windows,
  `src/shared/ui/fields/` what the panels and the windows ask, and `src/shared/ui/lists/` the lists put in order.
- `--band` is the dark strip of the theme: the top bar, the dice, the titles of the blocks and of the windows wear it.
- `src/app/` contains the page and the top bar; `src/features/` groups components and their styles by domain (`character`,
  `editing`, `inventory`, `search`, and others).
- `src/features/dice/components/` has three: `Rolls.css` for everything that rolls, `Dock.css` for the bar at the bottom, and
  `Flash.css` for the dice that fall over the page.

When a stylesheet maps to one React component, use the exact component basename and casing (for
example, `Toolbar.tsx` uses `Toolbar.css`). Keep intentionally shared stylesheet names
descriptive. Keep the manifest order in `style.css` stable: later modules refine earlier rules. Place
new rules with the component group that owns them; avoid global catch-all files.
