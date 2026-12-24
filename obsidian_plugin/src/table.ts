import { CONJUNCTION_MS, conjunctionOf } from '@/features/dice/model/conjunction';
import { DICE_SET_FIELD, DICE_SETS, type DiceSetId } from '@/features/dice/model/diceSets';
import { DISASTER_GLOOM } from '@/features/dice/model/disasterGloom';
import { tintOf } from '@/features/dice/model/dye';
import {
  diceSetOf, RANDOM_DICE, randomDiceFor, setRandomPool,
} from '@/features/dice/model/randomDice';
import { recolored } from '@/features/dice/model/tint';
import { TRIUMPH_LIGHT } from '@/features/dice/model/triumphLight';
import { createDiceThrow } from '@/features/dice/scene/diceThrow';
import { warmUpDice } from '@/features/dice/scene/warmUp';
import { prefersStillness } from '@/shared/utils/stillness';
import { dyeFor, type Choice } from './choice';
import type { AskedDie } from './diceRoller';
import { language } from './words';

export interface Look extends Choice {
  size: number;
  /** How long the dice stay once they have stopped. 0 waits for a click. */
  staysMs: number;
}

/** What is on the table: chance has spoken. */
type TableLook = Look & { set: DiceSetId };

/** More than this would be a heap that nobody can read, and that takes long to fall. */
const MOST_DICE = 80;
/** Whatever happens, a result is not held back any longer. */
const LONGEST_MS = 10_000;
const FADES_MS = 300;
/** By then, every effect is over. */
const EFFECT_MS = 4560;

declare global {
  interface Window {
    /** The window that the player uses: Obsidian may have several. */
    activeDocument?: Document;
  }
}

/** Where the dice are drawn, with the colour they take from there. */
function createHost(page: Document, { set, color }: TableLook) {
  const host = page.createElement('div');
  host.className = 'chroniques-des-table';
  host.dataset.set = set;
  host.setAttribute('aria-hidden', 'true');
  const dye = dyeFor(color, page);
  // A set of a single colour takes it as a whole, and so does the light around it.
  const [tint, gloom] = [tintOf(set, dye), DISASTER_GLOOM[set]];
  host.style.setProperty('--dice-dye', dye);
  host.style.setProperty('--triumph', recolored(TRIUMPH_LIGHT[set], tint));
  host.style.setProperty('--gloom', gloom ? recolored(gloom, tint) : null);
  // Some scenes have something to say.
  host.lang = language();
  page.body.append(host);
  return host;
}

/** Tells which dice the formula leaves out, as Dice Roller will do in its turn. */
const settle = (handful: readonly AskedDie[]) => handful.map((die) => {
  const { sides, value, keep } = die;
  if (!keep) return { sides, value, dropped: false };
  const direction = keep.rank === 'highest' ? -1 : 1;
  const kept = handful.filter(({ group }) => group === die.group).sort((a, b) => direction * (a.value - b.value)).slice(0, keep.count);
  return { sides, value, dropped: !kept.includes(die) };
});

/** A natural 20 or a natural 1. The same rule as on the sheet: one d20 counts, and nothing else. */
function criticalOf(dice: ReturnType<typeof settle>) {
  const [kept, ...others] = dice.filter(({ dropped }) => !dropped);
  if (!kept || others.length || kept.sides !== 20) return null;
  if (kept.value === 20) return 'reussite';
  return kept.value === 1 ? 'echec' : null;
}

/** Shows dice over the page. Those asked at the same time are thrown together, and the next ones take their place. */
export function createTable(readLook: () => Look) {
  let asked: { die: AskedDie; tell: (isShown: boolean) => void }[] = [];
  let clear = () => {};
  let warmed = '';
  let throws = 0;
  // Every set is here from the start.
  setRandomPool(DICE_SETS.map(({ id }) => id));

  /** Paints the dice ahead of time, while nobody needs the computer. */
  function warmUp() {
    const chosen = readLook();
    const look = { ...chosen, set: diceSetOf({ [DICE_SET_FIELD]: chosen.set }) };
    const wanted = `${look.set} ${look.color}`;
    if (warmed === wanted) return;
    warmed = wanted;
    const host = createHost(document, look);
    warmUpDice(look.set, () => warmed === wanted, { host })
      .catch((error: unknown) => console.warn('Chroniques : les dés seront préparés au premier lancer.', error))
      .finally(() => host.remove());
  }

  function throwAsked() {
    const handful = asked;
    asked = [];
    clear();
    const tell = (isShown: boolean) => handful.forEach((one) => one.tell(isShown));
    const page = window.activeDocument ?? document;
    // A page out of sight does not draw: the result does not wait for it.
    if (page.hidden) return tell(true);
    if (handful.length > MOST_DICE) return tell(false);

    const chosen = readLook();
    throws += 1;
    const look = { ...chosen, set: chosen.set === RANDOM_DICE ? randomDiceFor(throws) : chosen.set };
    const dice = settle(handful.map(({ die }) => die));
    const isStill = prefersStillness();
    const isOver = !handful.some(({ die }) => die.mayChange);
    const critical = look.effects && isOver && !isStill ? criticalOf(dice) : null;
    // The sun and the moon only meet with their own dice: here, there is nothing to find.
    const hasConjunction = look.effects && isOver && !isStill && look.set === 'eclipse' && conjunctionOf(dice) !== null;
    const longest = hasConjunction ? CONJUNCTION_MS : EFFECT_MS;
    const host = createHost(page, look);
    let animation: ReturnType<typeof createDiceThrow> | undefined;
    let timer = 0;
    const leaveNow = () => {
      window.clearTimeout(timer);
      page.removeEventListener('pointerdown', leaveNow, true);
      animation?.destroy();
      host.remove();
      clear = () => {};
      tell(true);
      // Chance has other dice to make ready, now that these are gone.
      warmUp();
    };
    clear = leaveNow;
    timer = window.setTimeout(leaveNow, LONGEST_MS);
    const giveUp = (error: unknown) => {
      console.error('Chroniques : les dés n’ont pas pu être dessinés.', error);
      // Dice Roller shows its own, then.
      tell(false);
      leaveNow();
    };
    try {
      animation = createDiceThrow(host, dice, {
        critical, reducedMotion: isStill, manual: false, power: 1, spin: 1, size: look.size, set: look.set, hasCard: false, hasConjunction,
      });
      animation.play(() => {
        window.clearTimeout(timer);
        // The page darkens for the light to show, whatever its theme.
        host.dataset.landed = '';
        if (hasConjunction) host.dataset.conjunction = '';
        else if (critical) host.dataset.critical = critical;
        tell(true);
        if (!look.staysMs) return;
        timer = window.setTimeout(() => {
          host.classList.add('is-leaving');
          timer = window.setTimeout(leaveNow, FADES_MS);
        }, critical || hasConjunction ? Math.max(look.staysMs, longest) : look.staysMs);
      }, () => {}).catch(giveUp);
      // One click sends the dice away, even in the air.
      page.addEventListener('pointerdown', leaveNow, true);
    } catch (error) {
      giveUp(error);
    }
    return undefined;
  }

  return {
    throwDie: (die: AskedDie) => new Promise<boolean>((tell) => {
      asked.push({ die, tell });
      if (asked.length === 1) queueMicrotask(throwAsked);
    }),
    warmUp,
    destroy() {
      clear();
      warmed = '';
    },
  };
}

export type Table = ReturnType<typeof createTable>;
