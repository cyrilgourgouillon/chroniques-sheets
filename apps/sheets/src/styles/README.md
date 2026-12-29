# Stylesheet structure

Paths starting with `src/` are relative to this application.

`../../style.css` is the CSS entry point and its import order defines the cascade.

- `src/styles/foundations/` contains font faces, tokens, themes, and global resets. The common tokens and die shapes
  are imported from `@chroniques/ui/tokens.css` and `@chroniques/dice-react/shapes.css` so Sheets and Dice stay in sync.
- `@chroniques/ui/themes.css` gives each theme its colours, and derives the dark tiles from them. `foundations/diceColors.css`
  has the dice that go with it. `src/styles/themes/` has what the
  colours cannot do: the syntax of the code editors, and what each theme found with dice shares with them. Most bands are poured
  from the bars to the stone of their theme (`src/features/character/model/resin.ts`), the others are painted by `bandScenes.ts`.
- `@chroniques/ui/controls.css` has the controls that Dice wears too: bar, tabs, segments, buttons, fields, window, drawer.
  `src/styles/controls.css` holds the little that only Sheets adds. A change to a shared control shows in both applications.
- `src/shared/ui/blocks/` styles the pale blocks of the sheet and their cards, `src/shared/ui/common/` the text that
  shows when a name is cut, `src/shared/ui/fields/` the abilities and the dice among the choices of a panel, and `src/shared/ui/lists/` the lists put in order.
- `--band` is the dark strip of the theme: the top bar, the dice, the titles of the blocks and of the windows wear it.
- `src/app/` contains the page and the top bar; `src/features/` groups components and their styles by domain (`character`,
  `editing`, `inventory`, `search`, and others).
- `src/features/dice/components/` keeps the sheet controls in `Rolls.css`, the dock and tray in `Dock.css`, and the overlay,
  strikes and follow-up actions in `Flash.css`. The shared result card, history lines and dice set styles come from
  `@chroniques/dice-react/results.css`. Change those components in `packages/dice-react/src/` to keep all three surfaces in sync.

When a stylesheet maps to one React component, use the exact component basename and casing (for
example, `Toolbar.tsx` uses `Toolbar.css`). Keep intentionally shared stylesheet names
descriptive. Keep the manifest order in `style.css` stable: later modules refine earlier rules. Place
new rules with the component group that owns them; avoid global catch-all files.
