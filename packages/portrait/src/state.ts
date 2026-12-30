import { say, type Answer } from './names';
import type { Look } from './pixels/portrait';

/** How somebody is doing, where no sheet tells it. */
export const STATES = [
  { value: 'well', label: say('En forme', 'Well') },
  { value: 'hurt', label: say('Blessé', 'Hurt'), feminine: say('Blessée', 'Hurt') },
  { value: 'down', label: say('À terre', 'Down') },
  { value: 'poisoned', label: say('Empoisonné', 'Poisoned'), feminine: say('Empoisonnée', 'Poisoned') },
  { value: 'petrified', label: say('Pétrifié', 'Petrified'), feminine: say('Pétrifiée', 'Petrified') },
] as const satisfies readonly Answer[];
export type State = (typeof STATES)[number]['value'];

export const inState = (look: Look, state: State): Look => {
  if (state === 'well') return look;
  return state === 'hurt' || state === 'down' ? { ...look, health: state } : { ...look, conditions: [state] };
};
