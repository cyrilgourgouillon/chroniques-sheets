import { pause } from '@/shared/utils/idle';
import type { DiceSetId } from '../model/diceSets';
import { createDiceStage } from './diceStage';
import { createDieFigure } from './dieFigure';
import { createGuestMaterials, type DieMaterials } from './dieMaterials';
import { createGlow } from './glow';

export type Company = ReadonlyMap<DiceSetId, DieMaterials>;

/**
 * Paints dice of several sets for one throw, one at a time and out of sight: all at once, the page would stop for as long
 * as it takes. They are released by whoever asked for them, even when nobody waits any more.
 */
export async function gatherCompany(host: HTMLElement, dice: readonly { sides: number; from: DiceSetId }[], isWanted: () => boolean) {
  const company = new Map<DiceSetId, DieMaterials>();
  const stage = createDiceStage(document.createElement('div'));
  const shadows = createGlow([0, 0, 0], { core: 0.3 });
  for (const { sides, from } of dice) {
    if (!isWanted()) break;
    const materials = company.get(from) ?? createGuestMaterials(host, from);
    company.set(from, materials);
    const figure = createDieFigure({ sides, value: 1, dropped: false }, materials, shadows.add(stage.scene));
    stage.scene.add(figure.object);
    // eslint-disable-next-line no-await-in-loop -- one die at a time is the point
    await stage.prepare();
    figure.destroy();
    stage.scene.remove(figure.object);
    // eslint-disable-next-line no-await-in-loop -- the page answers in the meantime
    await pause(0);
  }
  shadows.destroy();
  return { company: company as Company, leave: () => company.forEach((materials) => materials.destroy()) };
}
