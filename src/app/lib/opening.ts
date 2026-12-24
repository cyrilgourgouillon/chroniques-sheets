/**
 * What `index.html` shows until the sheet is there, on its own: at that time, nothing of the app has arrived. It wears
 * the colours of the last visit, which are kept from here.
 */
const STORAGE_KEY = 'chroniques-opening';

export const endOpening = () => document.getElementById('opening')?.remove();

/** To be called once the page wears its theme. */
export function rememberOpeningColors() {
  const styles = getComputedStyle(document.body);
  const read = (name: string) => styles.getPropertyValue(name).trim();
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ a: read('--page-a'), b: read('--page-b'), gem: read('--stone') }));
  } catch {
    // It opens in the colours of the first day.
  }
}
