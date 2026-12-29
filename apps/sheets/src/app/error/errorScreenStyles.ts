/**
 * The styles of the error page travel with it: the stylesheet of the app may be part of the
 * problem. Its colours are used when they are there, and each has a value of its own.
 */
export const ERROR_SCREEN_STYLES = `
.app-error {
  --paper: var(--parch, #fbf9f3);
  --text: var(--ink, #202722);
  --quiet: var(--ink-light, #58645d);
  --page-accent: var(--accent, #9b442f);
  --line: var(--border, #d2c7b5);
  box-sizing: border-box;
  display: grid;
  min-height: 100vh;
  min-height: 100dvh;
  place-items: center;
  padding: 24px 16px;
  background: linear-gradient(150deg, var(--page-a, #4d3323), var(--page-b, #171e1b));
  color: var(--text);
  font: 16px/1.55 var(--ui-font, 'DM Sans', 'Segoe UI', sans-serif);
}
.app-error * { box-sizing: border-box; }
.app-error-card { width: min(680px, 100%); padding: clamp(20px, 5vw, 40px); border-radius: 18px; background: var(--paper); box-shadow: 0 30px 90px rgba(0, 0, 0, .5); }
.app-error-top { display: grid; grid-template-columns: auto minmax(0, 1fr); align-items: center; gap: clamp(16px, 4vw, 30px); }
.app-error-die { width: clamp(84px, 20vw, 124px); rotate: -9deg; }
.app-error h1 { margin: 0 0 6px; outline: 0; color: var(--page-accent); font: 400 clamp(27px, 6vw, 38px)/1.12 var(--display-font, 'Marcellus', Georgia, serif); }
.app-error p { margin: 0; }
.app-error-lead { font-size: 17px; }
.app-error-card > .app-error-safe { display: flex; align-items: center; gap: 10px; margin-top: 22px; padding: 11px 14px; border-radius: 9px; background: color-mix(in srgb, var(--success, #3d6f51) 11%, var(--paper)); }
.app-error-safe svg { flex: none; width: 20px; color: var(--success, #3d6f51); }
.app-error-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 20px; }
.app-error button { min-height: 44px; padding: 8px 18px; border: 1px solid var(--line); border-radius: 10px; background: color-mix(in oklab, var(--paper) 94%, var(--text)); color: var(--text); font: 650 15px/1.3 var(--ui-font, 'DM Sans', 'Segoe UI', sans-serif); cursor: pointer; }
.app-error button:hover { border-color: var(--page-accent); color: var(--page-accent); }
.app-error button.app-error-primary { border-color: var(--page-accent); background: var(--page-accent); color: var(--on-accent, #fff); }
.app-error button.app-error-primary:hover { filter: brightness(.9); }
.app-error :is(button, summary):focus-visible { outline: 3px solid var(--page-accent); outline-offset: 2px; }
.app-error h2 { margin: 26px 0 4px; font: 700 16px var(--ui-font, 'DM Sans', 'Segoe UI', sans-serif); }
.app-error-hint { color: var(--quiet); font-size: 14.5px; }
.app-error-others { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 230px), 1fr)); gap: 8px; margin: 10px 0 0; padding: 0; list-style: none; }
.app-error-others button { display: grid; width: 100%; padding: 8px 14px; text-align: start; }
.app-error-others small { color: var(--quiet); font-size: 13px; font-weight: 400; }
.app-error details { margin-top: 26px; border-top: 1px solid var(--line); padding-top: 12px; }
.app-error summary { width: fit-content; min-height: 32px; color: var(--quiet); font-size: 14.5px; cursor: pointer; }
.app-error pre { max-height: 220px; margin: 8px 0 10px; padding: 12px; overflow: auto; border-radius: 9px; background: color-mix(in srgb, var(--text) 7%, var(--paper)); color: var(--text); font: 12.5px/1.5 ui-monospace, SFMono-Regular, Consolas, monospace; white-space: pre-wrap; overflow-wrap: anywhere; }
.app-error details button { min-height: 40px; padding: 6px 14px; font-size: 14px; }
@media (max-width: 480px) { .app-error-actions button { flex: 1 1 100%; } }
@media (prefers-reduced-motion: no-preference) {
  .app-error-die { animation: app-error-land 620ms cubic-bezier(.2, .9, .3, 1.25) both; }
  @keyframes app-error-land { from { opacity: 0; transform: translateY(-60px) rotate(-150deg); } }
}
`;
