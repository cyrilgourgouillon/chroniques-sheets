import type { Look } from '@chroniques/portrait';
import { setUpCamp } from './pixels/camp';
import { setUpHalt } from './pixels/halt';
import { setUpParty } from './pixels/party/party';
import {
  NIGHT_SIGHTS, PARTY_SIGHTS, type DaySight, type NightSight, type PartySight,
} from './pixels/sights';

/** The moment that shows each of them best. */
export const BEST_MOMENTS: Record<NightSight | DaySight | PartySight, number> = {
  shootingStars: 44, fullMoon: 60, northernLights: 50, bloodMoon: 104, dragon: 34, crow: 33, butterfly: 52, cube: 60, snow: 40, bivouac: 40, village: 40, dungeon: 92, peak: 92, baths: 92, totality: 92,
};

/** One picture of a rare sight, as on a postcard. */
export function stillOf(look: Look, sight: NightSight | DaySight | PartySight, friends: readonly Look[] = []) {
  const tick = BEST_MOMENTS[sight];
  const place = PARTY_SIGHTS.find((known) => known === sight);
  if (place) return setUpParty([look, ...friends], place)({ tick });
  const night = NIGHT_SIGHTS.find((known) => known === sight);
  return night ? setUpCamp(look)({ tick, asleep: true, sight: night }) : setUpHalt(look)({ tick, bites: 0, sight: sight as DaySight });
}
