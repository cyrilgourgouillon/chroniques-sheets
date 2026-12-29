import {
  useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject,
} from 'react';
import type { DiceSetId } from '@chroniques/dice-3d';
import type { CardSide, ThrowGesture } from '@chroniques/dice-3d/interactive';
import {
  DieShape, RollCard, useThrowAnimation, type DiceTable,
} from '@chroniques/dice-react';
import type { Roll } from '@chroniques/dice-core';

import type { PreviewScene } from './preview';
import type {
  DiceColor, Formula, Language, Settings,
} from './storage';
import {
  criticalTitle, dieLabels, modeNote, type Translate,
} from './words';

export interface Shot extends Formula {
  roll: Roll;
  /** Those of the moment it was thrown: changed later, they are for the next one. */
  settings: Settings;
  /** How the hand threw them, when one did. */
  gesture?: ThrowGesture;
  phase: 'rolling' | 'landed';
}

/** What lies on the velvet. The dice stay there from one roll to the next, whichever component draws them. */
export type Velveted = RefObject<DiceTable | null>;

/** Once it is there, the velvet is never empty between two states. */
let previewModule: typeof import('./preview') | undefined;

/** The latest of a function, for what is drawn once and lasts. */
function useLatest<Value>(value: Value) {
  const latest = useRef(value);
  latest.current = value;
  return latest;
}

/** The box, up to the edges of its side of the screen. */
export function Tray({ label, children }: { label: string; children: ReactNode }) {
  return (
    <section className="tray" aria-label={label}>
      <div className="felt">{children}</div>
    </section>
  );
}

interface PreviewProps {
  dice: number[];
  set: DiceSetId;
  color: DiceColor;
  size: number;
  instant: boolean;
  language: Language;
  label: string;
  table: Velveted;
  launch: (gesture?: ThrowGesture) => void;
}

/** The dice of the next roll, already where they are thrown from. */
export function Preview({
  dice, set, color, size, instant, language, label, table, launch,
}: PreviewProps) {
  const host = useRef<HTMLDivElement>(null);
  const selection = useRef({ dice, size });
  const scene = useRef<PreviewScene | null>(null);
  const latest = useLatest(launch);
  useLayoutEffect(() => {
    selection.current = { dice, size };
    scene.current?.show(selection.current);
  }, [dice, size]);

  useEffect(() => {
    let cancelled = false;
    let known = '';
    const measure = (node: HTMLElement) => `${node.clientWidth}x${node.clientHeight}`;
    const observer = new ResizeObserver(() => {
      if (!host.current || measure(host.current) === known) return;
      known = measure(host.current);
      scene.current?.resize();
    });
    const start = (module: typeof import('./preview')) => {
      const node = host.current;
      previewModule = module;
      if (cancelled || !node) return;
      const { createPreview } = module;
      scene.current = createPreview(node, set, {
        table: table.current,
        isStill: instant,
        labelOf: (sides) => dieLabels[language]('rollDie', { sides }) ?? '',
        onTouch: () => latest.current(),
        onThrow: (gesture) => latest.current(gesture),
      });
      known = measure(node);
      scene.current.show(selection.current);
      observer.observe(node);
    };
    const giveUp = () => {
      // The numbered shapes underneath remain usable without WebGL.
      if (cancelled) return;
      scene.current?.destroy();
      scene.current = null;
    };
    if (previewModule) {
      try { start(previewModule); } catch { giveUp(); }
    } else import('./preview').then(start).catch(giveUp);
    return () => {
      cancelled = true;
      observer.disconnect();
      if (scene.current) Object.assign(table, { current: scene.current.readTable() });
      scene.current?.destroy();
      scene.current = null;
    };
    // The page tells the colour to the materials.
  }, [set, color, instant, language, table, latest]);

  return (
    <div ref={host} className="preview" tabIndex={-1}>
      <button type="button" className="standin" aria-label={label} style={{ fontSize: `${size / 100}em` }} onClick={() => launch()}>
        {dice.map((sides, i) => (
          <span key={i} className="face" data-sides={sides}>
            <DieShape sides={sides} />
            <b>{sides === 100 ? '%' : sides}</b>
          </span>
        ))}
      </button>
    </div>
  );
}

interface ThrowProps {
  shot: Shot;
  t: Translate;
  table: Velveted;
  onLand: () => void;
  onReroll: (place: number) => void;
  /** All of them again, by hand. */
  onThrow: (gesture: ThrowGesture) => void;
}

const NOTHING = () => {};

/** The dice in the air, then their result laid on the velvet, where it hides none of them. */
export function Throw({
  shot: {
    roll, mode, phase, settings, gesture,
  }, t, table, onLand, onReroll, onThrow,
}: ThrowProps) {
  const scene = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState<CardSide>('bottom');
  /** Whether the dice can be picked on the velvet. Without WebGL, only those of the card are there. */
  const [hasDice, setHasDice] = useState(false);
  /** In a hand, they have no result any more. */
  const [isHeld, setHeld] = useState(false);
  const {
    set, language, instant, effects,
  } = settings;
  const landed = phase === 'landed';
  const land = useCallback((next: CardSide) => {
    setSide(next);
    setHeld(false);
    setHasDice(!!scene.current?.querySelector('canvas'));
    onLand();
  }, [onLand]);
  const { uncover, point } = useThrowAnimation(scene, roll, {
    active: true,
    hasCard: true,
    isAnimated: !instant,
    reducedMotion: instant,
    manual: false,
    table,
    gesture,
    translate: dieLabels[language],
    power: 1,
    spin: 1,
    size: settings.size / 100,
    set,
    effects,
    onLand: land,
    onGrab: NOTHING,
    onReroll,
    onThrow,
    onHold: setHeld,
  });
  useLayoutEffect(() => {
    const card = result.current?.querySelector('.result-card');
    if (landed && hasDice && card) uncover(card);
  }, [landed, hasDice, uncover]);

  return (
    <>
      <div className="throw" ref={scene} tabIndex={-1} />
      {landed && (
        <div className="result" ref={result} data-side={side} data-held={isHeld || undefined}>
          <RollCard
            roll={roll}
            set={set}
            side={side}
            note={modeNote(t, mode)}
            criticalTitle={criticalTitle(t, roll.critical)}
            pick={{
              onReroll,
              onPoint: point,
              label: (sides, value) => dieLabels[language]('rerollThisDie', { sides, value }),
              isDouble: hasDice,
            }}
          />
        </div>
      )}
    </>
  );
}
