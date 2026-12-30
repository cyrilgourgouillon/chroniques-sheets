import { JSDOM } from 'jsdom';

/**
 * Minimal browser environment for hook/component tests. Must be imported before
 * any React DOM module: tests use dynamic imports after calling `installDom`.
 */
export function installDom(url = 'http://localhost/') {
  const dom = new JSDOM('<!doctype html><html><body><main></main></body></html>', {
    url,
    pretendToBeVisual: true,
  });
  const { window } = dom;
  const globals = {
    window,
    document: window.document,
    navigator: window.navigator,
    localStorage: window.localStorage,
    sessionStorage: window.sessionStorage,
    HTMLElement: window.HTMLElement,
    HTMLInputElement: window.HTMLInputElement,
    Element: window.Element,
    Node: window.Node,
    Event: window.Event,
    KeyboardEvent: window.KeyboardEvent,
    MouseEvent: window.MouseEvent,
    StorageEvent: window.StorageEvent,
    DOMException: window.DOMException,
    getComputedStyle: window.getComputedStyle.bind(window),
    requestAnimationFrame: window.requestAnimationFrame.bind(window),
    cancelAnimationFrame: window.cancelAnimationFrame.bind(window),
  };
  Object.entries(globals).forEach(([key, value]) => {
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
  });
  // jsdom speaks English, and the tests read French.
  window.localStorage.setItem('chroniques-language', 'fr');
  // jsdom ships without the popover API used by the status toast.
  if (!window.HTMLElement.prototype.showPopover) {
    window.HTMLElement.prototype.showPopover = function showPopover() { this.dataset.popoverOpen = 'true'; };
    window.HTMLElement.prototype.hidePopover = function hidePopover() { delete this.dataset.popoverOpen; };
  }
  return window;
}

export async function reactTesting() {
  const rtl = await import('@testing-library/react');
  const react = await import('react');
  return { ...rtl, react };
}
