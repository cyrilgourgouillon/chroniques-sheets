/**
 * Since its version 18.2, Safari passes every click off as one of a mouse, that of a finger included. Only the press before it
 * tells the truth: https://bugs.webkit.org/show_bug.cgi?id=282988
 */
export const clickLikeSafari = (page) => page.evaluate(() => {
  const { get } = Object.getOwnPropertyDescriptor(PointerEvent.prototype, 'pointerType');
  Object.defineProperty(PointerEvent.prototype, 'pointerType', {
    configurable: true,
    get() { return this.type === 'click' ? 'mouse' : get.call(this); },
  });
});
