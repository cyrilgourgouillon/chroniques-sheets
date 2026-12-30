/** What scrolls when this is out of sight. Null when nothing has to. */
export const scrollerOf = (element: HTMLElement): HTMLElement | null => {
  const { parentElement: parent } = element;
  if (!parent) return null;
  return parent.scrollHeight > parent.clientHeight && /auto|scroll/.test(getComputedStyle(parent).overflowY) ? parent : scrollerOf(parent);
};
