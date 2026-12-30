<!-- openwolf:begin -->
# OpenWolf

This project uses OpenWolf for context management. Read and follow .wolf/OPENWOLF.md at session start. Check .wolf/cerebrum.md before generating code. Grep .wolf/anatomy.md for a file's path before reading it (never read the whole index).
<!-- openwolf:end -->

# Verification before commits

Before creating a commit, use the Node version in `.nvmrc` and run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build:site`, `npm run build:obsidian`, and the complete Playwright suites with `npm run test:e2e`, `npm run test:e2e:dice` and `npm run test:e2e:portraits`. Fix any failures and verify the full stack before committing.

# Workspace

Run npm from the root. Nx orchestrates five Vite applications, two of them Obsidian plugins, three browser test projects and six private TypeScript packages.
The sheets alias `@/` is local to Sheets. Use workspace package exports across project boundaries.
Never import an application from a package or another application. Keep dice-core free of DOM and React.
What has nothing to do with dice goes in packages/common: pixel art, small browser helpers. It knows neither dice nor React.
What every application wears goes in packages/ui: tokens, themes, fonts, logo, and the controls two applications share (`@chroniques/ui/controls`). Look there before writing a button, a switch or a field. Use its tokens instead of new colours. `--accent` is the colour of the actions. It knows nothing about dice.
What draws or dresses a character goes in packages/portrait, with its editor in `@chroniques/portrait/editor`: Sheets and Portraits share it. A sheet made before 6.5.0 keeps its face, to the last pixel, and a new field of the portrait is written in `other`. Portraits says nothing of what Sheets hides, and only ever reads its characters.
Keep the renderer lazy in Sheets. Dice Roller owns the result in Obsidian. Keep both plugins free of React.
Sheets exports use the version in `apps/sheets/package.json`. Each product is versioned independently.
Shared dice and gem names live in `packages/dice-3d/src/names.ts`. Keep both locales in sync.

# Finding your way

A character sheet for tabletop roleplaying games, played with a d20, that lives in the browser: React, TypeScript, no server. The interface is in French, with an English option. Code and comments are in English, the documentation is in French.

- `docs/carte-du-code.md`: where everything is, and which files to touch to add something. Read it before searching the whole repository.
- `docs/decisions.md`: where the application comes from, and the choices not to undo by accident.
- `docs/regles-interface.md`: what every screen of every application follows, on one page. Read it before adding or changing one.
- `docs/structure-json-personnage.md`: the format of a sheet, field by field.
- `docs/developpement.md`: the commands, the tests and the workspace. `docs/donnees.md`: what the browser keeps. The readme is the shop window: no technical detail in it.
- `apps/sheets/src/styles/README.md`: how the styles are organised. Dice wears the same tokens, bar and controls: the applications look like one family.
- `.agents/skills/`: the skills, shared by every agent. Those of `.claude/skills/` only point to them.

# Rules that are easy to miss

- Other Sheets text goes in `apps/sheets/src/shared/i18n/messages/`, in French and in English.
- A new field of the sheet is also documented, and added to `docs/exemple-personnage.json`.
- Nothing in the interface, the documentation or the pictures gives a secret away.
- Never add a dependency, a picture or a font without asking.
