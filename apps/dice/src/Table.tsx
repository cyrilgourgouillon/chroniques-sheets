import {
  useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode,
} from 'react';
import type { DiceSetId } from '@chroniques/dice-3d';
import type { CardSide } from '@chroniques/dice-3d/throw';
import { DieShape, RollCard, useThrowAnimation } from '@chroniques/dice-react';
import type { Roll } from '@chroniques/dice-core';

import type { PreviewScene } from './preview';
import type { DiceColor, Formula, Settings } from './storage';
import {
  criticalTitle, dieLabels, modeNote, type Translate,
} from './words';

export interface Shot extends Formula {
  roll: Roll;
  /** Those of the moment it was thrown: changed later, they are for the next one. */
  settings: Settings;
  phase: 'ready' | 'rolling' | 'landed';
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
  label: string;
  launch: () => void;
}

export function Preview({
  dice, set, color, size, instant, label, launch,
}: PreviewProps) {
  const host = useRef<HTMLButtonElement>(null);
  const selection = useRef({ dice, size });
  const scene = useRef<PreviewScene | null>(null);
  useLayoutEffect(() => {
    selection.current = { dice, size };
    scene.current?.draw(selection.current);
  }, [dice, size]);

  useEffect(() => {
    let cancelled = false;
    const observer = new ResizeObserver(() => scene.current?.draw(selection.current));
    import('./preview').then(({ createPreview }) => {
      const node = host.current;
      if (cancelled || !node) return;
      scene.current = createPreview(node, set);
      scene.current.draw(selection.current);
      observer.observe(node);
    }).catch(() => {
      // The numbered shapes underneath remain usable without WebGL.
      if (cancelled) return;
      scene.current?.destroy();
      scene.current = null;
    });
    return () => {
      cancelled = true;
      observer.disconnect();
      scene.current?.destroy();
      scene.current = null;
    };
    // The page tells the colour to the materials.
  }, [set, color]);

  // The first throw would leave the tray empty while its code arrives. Without a network, it says so itself.
  useEffect(() => { if (!instant) import('@chroniques/dice-3d/interactive').catch(() => {}); }, [instant]);
  return (
    <button type="button" ref={host} className="preview" aria-label={label} onClick={launch}>
      <span className="standin" aria-hidden="true" style={{ fontSize: `${size / 100}em` }}>
        {dice.map((sides, i) => (
          <span key={i} className="face" data-sides={sides}>
            <DieShape sides={sides} />
            <b>{sides === 100 ? '%' : sides}</b>
          </span>
        ))}
      </span>
    </button>
  );
}

interface ThrowProps {
  shot: Shot;
  t: Translate;
  onLand: () => void;
  onGrab: () => void;
  onReroll: (place: number) => void;
}

/** The dice in the air, then their result laid on the velvet, where it hides none of them. */
export function Throw({
  shot: {
    roll, mode, phase, settings,
  }, t, onLand, onGrab, onReroll,
}: ThrowProps) {
  const scene = useRef<HTMLDivElement>(null);
  const result = useRef<HTMLDivElement>(null);
  const [side, setSide] = useState<CardSide>('bottom');
  /** Whether the dice can be picked on the velvet. Without WebGL, only those of the card are there. */
  const [hasDice, setHasDice] = useState(false);
  const {
    set, language, instant, effects, manual,
  } = settings;
  const landed = phase === 'landed';
  const land = useCallback((next: CardSide) => {
    setSide(next);
    setHasDice(!!scene.current?.querySelector('canvas'));
    onLand();
  }, [onLand]);
  const { uncover, point } = useThrowAnimation(scene, roll, {
    active: true,
    hasCard: true,
    isAnimated: !instant,
    reducedMotion: instant,
    manual: manual && !roll.completes?.again,
    translate: dieLabels[language],
    power: 1,
    spin: 1,
    size: settings.size / 100,
    set,
    effects,
    onLand: land,
    onGrab,
    onReroll,
  });
  useLayoutEffect(() => {
    const card = result.current?.querySelector('.result-card');
    if (landed && hasDice && card) uncover(card);
  }, [landed, hasDice, uncover]);

  return (
    <>
      <div className="throw" ref={scene} />
      {landed && (
        <div className="result" ref={result} data-side={side}>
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
