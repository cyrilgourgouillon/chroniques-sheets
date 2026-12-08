import { generatePath } from 'react-router';

export const CHARACTER_ROUTE = '/personnages/:characterId';
export const COMBAT_ROUTE = `${CHARACTER_ROUTE}/combat`;

export function characterPath(characterId: string | null, combat = false) {
  return characterId ? generatePath(combat ? COMBAT_ROUTE : CHARACTER_ROUTE, { characterId }) : '/';
}
