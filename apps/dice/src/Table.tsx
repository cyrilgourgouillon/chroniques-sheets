import { useEffect, useRef, useState } from 'react';
import { DICE_SETS, type DiceSetId } from '@chroniques/dice-3d';
import { useThrowAnimation } from '@chroniques/dice-react';
import type { Roll } from '@chroniques/dice-core';

import type { BoxStyle } from './Box';

export type Language = 'fr' | 'en';
export interface Settings extends BoxStyle {
  set: DiceSetId;
  language: Language;
  manual: boolean;
  instant: boolean;
  effects: boolean;
}

export function Sample({ set }: { set: DiceSetId }) {
  const index = DICE_SETS.findIndex((item) => item.id === set);
  return <span className="sample" style={{ backgroundPosition: `center ${(100 * index) / (DICE_SETS.length - 1)}%` }} />;
}

const arrangement = [
  {
    sides: 20, x: 0, y: 0.32, turn: -0.14, size: 1.28,
  },
  {
    sides: 12, x: -2.18, y: -0.35, turn: 0.34, size: 1,
  },
  {
    sides: 8, x: 2.16, y: -0.38, turn: -0.38, size: 1.05,
  },
];

export function Preview({ set }: { set: DiceSetId }) {
  const host = useRef<HTMLDivElement>(null);
  const [fallback, setFallback] = useState(false);
  useEffect(() => {
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import('@chroniques/dice-3d/studio').then(({
      createDiceStage, createDieFigure, createDieMaterials, createGlow,
    }) => {
      const node = host.current;
      if (cancelled || !node) return;
      const stage = createDiceStage(node);
      const materials = createDieMaterials(node, set);
      const shadows = createGlow([0, 0, 0], { core: 0.3 });
      const figures = arrangement.map(({
        sides, x, y, turn, size,
      }) => {
        const figure = createDieFigure({ sides, value: sides, dropped: false }, materials, shadows.add(stage.scene));
        figure.rest(x, y);
        figure.perform({ turn });
        figure.object.scale.setScalar(size);
        stage.scene.add(figure.object);
        return figure;
      });
      const draw = () => {
        if (cancelled || !node.clientWidth || !node.clientHeight) return;
        stage.resize(Math.min(node.clientWidth / 9.6, node.clientHeight / 5.6, 78));
        stage.render();
      };
      const observer = new ResizeObserver(draw);
      dispose = () => {
        observer.disconnect();
        figures.forEach((figure) => figure.destroy());
        shadows.destroy();
        materials.destroy();
        stage.destroy();
      };
      stage.show();
      observer.observe(node);
      draw();
    }).catch(() => { if (!cancelled) setFallback(true); });
    return () => { cancelled = true; dispose?.(); };
  }, [set]);
  return <div ref={host} className="preview" data-gems={set === 'gems'} aria-hidden="true">{fallback && <Sample set={set} />}</div>;
}

type Translate = Parameters<typeof useThrowAnimation>[2]['translate'];
const labels: Record<Language, Translate> = {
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
    translate: labels[language],
    power: 1,
    spin: 1,
    size: 1.65,
    set,
    effects,
    onLand,
    onGrab,
    onReroll,
  });
  return <div className="throw" ref={scene} data-gems={set === 'gems'} />;
}
