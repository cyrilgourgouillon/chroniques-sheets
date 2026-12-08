import { generatePath } from 'react-router';

export const CHARACTER_ROUTE = '/characters/:characterId';
export const COMBAT_ROUTE = `${CHARACTER_ROUTE}/combat`;

// A 16-byte UUID leaves two data bits in the last unpadded Base64 character.
const SHORT_ID = /^[A-Za-z0-9_-]{21}[AQgw]$/;

export function characterIdFromRoute(routeId: string | undefined, aliases: Record<string, string> = {}) {
  if (routeId && Object.hasOwn(aliases, routeId)) return aliases[routeId];
  if (!routeId || !SHORT_ID.test(routeId)) return routeId;
  const bytes = atob(routeId.replaceAll('-', '+').replaceAll('_', '/'));
  const hex = Array.from(bytes, (byte) => byte.charCodeAt(0).toString(16).padStart(2, '0')).join('');
  return hex.replace(/^(.{8})(.{4})(.{4})(.{4})/, '$1-$2-$3-$4-');
}

export function characterPath(characterId: string | null, aliases: Record<string, string> = {}, combat = false) {
  if (!characterId) return '/';
  const alias = Object.keys(aliases).find((key) => aliases[key] === characterId);
  return generatePath(combat ? COMBAT_ROUTE : CHARACTER_ROUTE, { characterId: alias ?? characterId });
}
