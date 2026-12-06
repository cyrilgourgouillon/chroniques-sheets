# Stylesheet structure

`../../style.css` is the CSS entry point and its import order defines the cascade.

- `src/styles/foundations/` contains font faces, tokens, themes, and global resets.
- `src/shared/ui/common/`, `src/shared/ui/fields/`, and `src/shared/ui/lists/` contain reusable UI styles.
- `src/app/` contains the application shell styles; `src/features/` groups feature components and their styles by domain (`character`, `combat`,
  `campaign`, `magic`, `appearance`, `search`, and others).
- `src/features/dice/components/` contains the dice components and their stylesheet.

When a stylesheet maps to one React component, use the exact component basename and casing (for
example, `HeaderPanel.tsx` uses `HeaderPanel.css`). Keep intentionally shared stylesheet names
descriptive. Keep the manifest order in `style.css` stable: later modules refine earlier rules. Place
new rules with the component group that owns them; avoid global catch-all files.
