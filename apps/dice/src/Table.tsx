import { useEffect, useLayoutEffect, useRef } from 'react';
import { DICE_SETS, type DiceSetId } from '@chroniques/dice-3d';
import { DieShape, useThrowAnimation } from '@chroniques/dice-react';
import type { Roll } from '@chroniques/dice-core';

import type { BoxStyle } from './Box';
import type { PreviewScene } from './preview';

export type Language = 'fr' | 'en';
export interface Settings extends BoxStyle {
  set: DiceSetId;
  language: Language;
  size: number;
  manual: boolean;
  instant: boolean;
  effects: boolean;
}

export function Sample({ set }: { set: DiceSetId }) {
  const index = DICE_SETS.findIndex((item) => item.id === set);
  return <span className="sample" style={{ backgroundPosition: `center ${(100 * index) / (DICE_SETS.length - 1)}%` }} />;
}

interface PreviewProps {
  dice: number[];
  settings: Settings;
  label: string;
  launch: () => void;
}

export function Preview({
  dice, settings: { set, shape, size }, label, launch,
}: PreviewProps) {
  const host = useRef<HTMLButtonElement>(null);
  const selection = useRef({ dice, shape, size });
  const scene = useRef<PreviewScene | null>(null);
  useLayoutEffect(() => {
    selection.current = { dice, shape, size };
    scene.current?.draw(selection.current);
  }, [dice, shape, size]);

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
      // The numbered buttons underneath remain usable without WebGL.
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
  }, [set]);
  return (
    <button type="button" ref={host} className="preview" aria-label={label} onClick={launch} data-gems={set === 'gems'}>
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

type Translate = Parameters<typeof useThrowAnimation>[2]['translate'];
export const dieLabels: Record<Language, Translate> = {
  fr: (key, values) => ({
    rollDie: `Lancer le d${values?.sides}`,
    rollPercentileTens: 'Lancer les dizaines',
    rollPercentileOnes: 'Lancer les unités',
    rerollThisDie: `Relancer le d${values?.sides} (${values?.value})`,
  })[key],
  en: (key, values) => ({
    rollDie: `Roll d${values?.sides}`,
    rollPercentileTens: 'Roll tens',
    rollPercentileOnes: 'Roll ones',
    rerollThisDie: `Reroll d${values?.sides} (${values?.value})`,
  })[key],
};

interface ThrowProps {
  roll: Roll;
  settings: Settings;
  onLand: () => void;
  onGrab: () => void;
  onReroll: (place: number) => void;
}

export function Throw({
  roll, settings, onLand, onGrab, onReroll,
}: ThrowProps) {
  const scene = useRef<HTMLDivElement>(null);
  const {
    set, language, instant, effects, manual,
  } = settings;
  useThrowAnimation(scene, roll, {
    active: true,
    hexagonal: settings.shape === 'hexagon',
    hasCard: false,
    isAnimated: !instant,
    reducedMotion: instant,
    manual: manual && !roll.completes?.again,
    translate: dieLabels[language],
    power: 1,
    spin: 1,
    size: settings.size / 100,
    set,
    effects,
    onLand,
    onGrab,
    onReroll,
  });
  return <div className="throw" ref={scene} data-gems={set === 'gems'} />;
}
