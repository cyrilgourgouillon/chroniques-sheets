import {
  activeConditions, characterLevel, DEATH_SAVE_FAILURE, DEATH_SAVE_SUCCESS, deathSaveMarks, hasInspiration, isDying,
} from '@/features/character/model';
import { getPreferences } from '@/shared/preferences';
import { fieldText } from '@/shared/sheet/fieldText';
import { concentrationSpell, readHitPoints } from '@/shared/sheet/model';
import type { SheetData } from '@/shared/sheet/types';
import {
  appearanceOf, metalOf, plain, type Look,
} from '@chroniques/portrait';
import { KEEPSAKES, type Fame } from './pixels/fame';

function healthOf(data: SheetData): Look['health'] {
  if (isDying(data)) return 'down';
  const { current, maximum } = readHitPoints(data);
  // Without its hit points filled in, a sheet says nothing about them.
  return maximum && fieldText(data.points_vie_actuel).trim() && current <= maximum / 2 ? 'hurt' : 'well';
}

/** Two names that every table has heard at least once. */
export function fameOf(name: unknown): Fame | null {
  const words = plain(name).split(/[^a-z]+/);
  if (words.includes('minsc')) return 'hamster';
  return words.includes('vecna') ? 'lostEye' : null;
}

/** Everything the portrait shows of a sheet: what the player chose, and how the character is doing. */
export function readLook(data: SheetData): Look {
  const fame = getPreferences().plainSheet ? null : fameOf(data.nom_personnage);
  return {
    ...appearanceOf(data),
    metal: metalOf(characterLevel(data)),
    health: healthOf(data),
    inspired: hasInspiration(data),
    focused: Boolean(concentrationSpell(data)),
    conditions: activeConditions(data).map(({ value }) => value),
    deathSaves: { successes: deathSaveMarks(data, DEATH_SAVE_SUCCESS), failures: deathSaveMarks(data, DEATH_SAVE_FAILURE) },
    keepsake: fame && KEEPSAKES[fame],
  };
}
