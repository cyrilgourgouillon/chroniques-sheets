import { sleepingCat, type CatLook } from '../cat';
import { mix, rgb } from '../color';
import type { PixelGrid } from '../PixelGrid';
import { AT_REST, drawCharacter, type Look } from '../portrait';
import { baths } from './baths';
import { bivouac } from './bivouac';
import {
  CLINKS, drawFroth, drawRaisedMug, heightOf, SHOULDERS, TOAST_FOR,
} from './cheers';
import { dungeon } from './dungeon';
import { inn } from './inn';
import { peak } from './peak';
import {
  PARTY, SEATS, WAIST, type Place,
} from './place';
import { snow } from './snow';
import { MUG } from './tableware';
import { totality } from './totality';
import { village } from './village';

const PLACES = {
  inn, snow, bivouac, village, dungeon, peak, baths, totality,
} satisfies Record<string, Place>;
export type PlaceName = keyof typeof PLACES;

/** The first row of the drawing of a character. */
const topOf = (isBehind: boolean) => (isBehind ? 11 : 28);
/** The head of whoever sits there, as shares of the picture. */
export const headAt = (seat: number) => {
  const { x, isBehind } = SEATS[seat];
  return {
    left: (x - 14) / PARTY.width, top: (topOf(isBehind) + 3) / PARTY.height, width: 28 / PARTY.width, height: (isBehind ? 24 : 34) / PARTY.height,
  };
};

export interface PartyMoment {
  tick: number;
  /** For how many pictures the last toast has lasted. */
  sinceToast?: number;
  /** Who raises their mug: a seat, or everybody. */
  toasting?: number | 'all';
  cat?: CatLook | null;
}

/** Everybody in the same place. The character comes first in `looks`, then the friends. */
export function setUpParty(looks: readonly Look[], name: PlaceName = 'inn') {
  const place: Place = PLACES[name];
  const [background, front] = [place.backdrop(), place.front()];
  const guests = looks.slice(0, SEATS.length).map((own, seat) => {
    const look = place.dress?.(own) ?? own;
    const { x, isBehind } = SEATS[seat];
    const [awake, blinking, happy] = (['open', 'shut', 'happy'] as const).map((eyes) => {
      const drawn = drawCharacter(look, { pose: { ...AT_REST, eyes }, isArmed: place.isArmed === true, light: place.light });
      const character = place.touch?.(drawn) ?? drawn;
      return isBehind ? character.map((pixel) => mix(pixel, rgb(place.far), 0.22)) : character;
    });
    return {
      look, seat, isBehind, left: x - 24, top: topOf(isBehind), awake, blinking, happy,
    };
  });
  type Guest = typeof guests[number];
  const free = SEATS[guests.length];

  return ({
    tick, sinceToast = Infinity, toasting = 'all', cat = null,
  }: PartyMoment) => {
    const picture = background.map((pixel) => pixel);
    place.behind?.(picture, tick, guests.length);
    if (free && !free.isBehind) place.chair?.(picture, free.x);
    const isAll = toasting === 'all';
    // Nobody is ever quite on time.
    const raises = (seat: number) => (isAll || toasting === seat ? heightOf(sinceToast - (seat % 3 === 1 ? 1 : 0)) : 0);
    // Behind, it has to clear the heads of those in front.
    const mugTop = ({ seat, top, isBehind }: Guest) => Math.round(top + 34 - raises(seat) * ((isBehind ? 25 : 15) + ((seat * 2) % 4)));
    const draw = (guest: Guest) => {
      const {
        seat, left, top, awake, blinking, happy,
      } = guest;
      const height = raises(seat);
      const breath = Math.floor((tick + seat * 4) / 10) % 2;
      let character = (tick + seat * 13) % (37 + seat * 3) < 2 ? blinking : awake;
      if (height > 0 || (isAll && sinceToast < TOAST_FOR + 6)) character = happy;
      // Without a mug to raise, they jump for joy.
      const jump = place.isArmed && height > 0 ? Math.round(Math.abs(Math.sin((sinceToast + seat) * 0.6)) * 4) : 0;
      picture.fill(left, top - jump, character.width, WAIST + 2 - top + jump, (x, y) => character.at(x - left, y - top - breath + jump));
      if (height > 0 && !place.isArmed) drawRaisedMug(picture, guest.look, left + 24, { shoulders: top + SHOULDERS, top: mugTop(guest) });
    };
    guests.filter(({ isBehind }) => isBehind).forEach(draw);
    guests.filter(({ isBehind }) => !isBehind).forEach(draw);
    place.among?.(picture, tick);
    picture.stamp(front);
    if (!place.isArmed) {
      guests.forEach((guest) => {
        if (raises(guest.seat) > 0) drawFroth(picture, guest.left + 43, mugTop(guest), sinceToast - CLINKS);
        else if (!guest.isBehind) picture.stamp(MUG, guest.left + 35, WAIST);
      });
    }
    if (cat && place.bed) {
      const asleep = sleepingCat(cat, tick, place.bed.left, place.bed.feet);
      picture.stamp(asleep.picture, asleep.x, asleep.y);
    }
    place.before?.(picture, tick, guests.length);
    return picture;
  };
}
