/** A part of the window, in pixels. */
export type Box = Record<'top' | 'left' | 'width' | 'height', number>;
type Size = Pick<Box, 'width' | 'height'>;
type View = Pick<Window, 'innerWidth' | 'innerHeight'>;

/** The light goes a little past what it is on, and stays in the window. */
const AROUND = 7;
const EDGE = 4;
const MARGIN = 12;

const within = (value: number, least: number, most: number) => Math.max(least, Math.min(value, Math.max(least, most)));

export function spotlightOn(target: Pick<DOMRect, 'top' | 'left' | 'right' | 'bottom'>, { innerWidth, innerHeight }: View): Box {
  const [left, right] = [within(target.left - AROUND, EDGE, innerWidth - EDGE), within(target.right + AROUND, EDGE, innerWidth - EDGE)];
  const [top, bottom] = [within(target.top - AROUND, EDGE, innerHeight - EDGE), within(target.bottom + AROUND, EDGE, innerHeight - EDGE)];
  return {
    top, left, width: right - left, height: bottom - top,
  };
}

/**
 * How far from the top of the window a part should be, for the card to fit under it: the two of them in the middle of
 * what the bar of the page leaves. Too tall for that, it is read from its top.
 */
export function scrollPlace(height: number, card: number, { head, innerHeight }: { head: number; innerHeight: number }) {
  const left = innerHeight - head - height - card - MARGIN - AROUND * 2;
  return head + AROUND + MARGIN + Math.max(0, left / 2 - MARGIN);
}

/** Everything but the light: above it, under it, and on both sides. */
export const shadesAround = ({
  top, left, width, height,
}: Box, { innerWidth, innerHeight }: View): Box[] => [
  {
    top: 0, left: 0, width: innerWidth, height: top,
  },
  {
    top, left: 0, width: left, height,
  },
  {
    top, left: left + width, width: innerWidth - left - width, height,
  },
  {
    top: top + height, left: 0, width: innerWidth, height: innerHeight - top - height,
  },
];

/**
 * Where the card tells about the light without hiding it: under, over, then on the side with the most room. When there
 * is none left, at the foot of that side: what is lit up is read from its top.
 */
export function placeCard(light: Box, card: Size, { innerWidth, innerHeight }: View) {
  const besides = within(light.left, MARGIN, innerWidth - card.width - MARGIN);
  const under = light.top + light.height + MARGIN;
  if (under + card.height + MARGIN <= innerHeight) return { top: under, left: besides };
  const over = light.top - MARGIN - card.height;
  if (over >= MARGIN) return { top: over, left: besides };
  const top = within(light.top + (light.height - card.height) / 2, MARGIN, innerHeight - card.height - MARGIN);
  const [before, after] = [light.left - MARGIN, innerWidth - light.left - light.width - MARGIN];
  if (Math.max(before, after) >= card.width + MARGIN) return { top, left: after >= before ? innerWidth - after : before - card.width };
  return { top: Math.max(MARGIN, innerHeight - card.height - MARGIN), left: after >= before ? Math.max(MARGIN, innerWidth - card.width - MARGIN) : MARGIN };
}
