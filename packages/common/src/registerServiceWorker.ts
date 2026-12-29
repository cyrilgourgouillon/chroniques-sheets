/**
 * Registers the service worker that makes an application usable with no network, from the folder of its page.
 *
 * Only in a production build: in dev it would sit in front of Vite's module
 * graph and serve stale files instead of hot updates.
 */
export const registerServiceWorker = (base: string) => {
  if (!('serviceWorker' in navigator)) return;

  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${base}sw.js`).catch(() => {
      // offline support is a bonus; the application works without it
    });
  });
};
