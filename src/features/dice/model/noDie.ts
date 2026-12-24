/** A die without a face, or not a single die: `d0`, `0d20`. Formulas that nobody can throw, and that somebody will type. */
export const isNoDie = (text: string) => /^(?:\d*\s*d\s*0+|0+\s*d\s*\d+)$/i.test(text.trim());

const listeners = new Set<(formula: string) => void>();

/** Throws it all the same. Only what is hidden in the page knows what comes of it. */
export const throwNoDie = (formula: string) => listeners.forEach((listener) => listener(formula.trim()));

export function onNoDie(listener: (formula: string) => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
