import { useEffect, useRef } from 'react';
import { DICE_SETS, pairedOff, type DiceSetId } from '@chroniques/dice-3d';
import { DieShape, useThrowAnimation } from '@chroniques/dice-react';
import type { createDieFigure as FigureFactory } from '@chroniques/dice-3d/studio';
import type { Roll } from '@chroniques/dice-core';

import type { BoxStyle } from './Box';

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

type DieResult = Parameters<typeof FigureFactory>[0];

interface PreviewProps {
  dice: number[];
  settings: Settings;
  label: string;
  launch: () => void;
}

// Display the faces that identify the dice. No random draw until launch.
function displayDice(dice: number[], set: DiceSetId) {
  const solids = dice.flatMap((sides): DieResult[] => {
    if (sides === 100) {
      return [
        {
          sides: 10, value: 0, dropped: false, percentile: 'tens',
        },
        {
          sides: 10, value: 0, dropped: false, percentile: 'ones',
        },
      ];
    }
    return [{ sides, value: sides, dropped: false }];
  });
  return pairedOff(set, solids);
}

export function Preview({
  dice, settings: { set, shape, size }, label, launch,
}: PreviewProps) {
  const host = useRef<HTMLButtonElement>(null);
  const scale = useRef(size);
  const redraw = useRef<(() => void) | null>(null);
  useEffect(() => {
    scale.current = size;
    redraw.current?.();
  }, [size]);
  useEffect(() => {
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import('@chroniques/dice-3d/studio').then(({
      createDiceStage, createDieFigure, createDieMaterials, createGlow, layoutTable, restingSpots,
    }) => {
      const node = host.current;
      if (cancelled || !node) return;
      const stage = createDiceStage(node);
      const materials = createDieMaterials(node, set);
      const shadows = createGlow([0, 0, 0], { core: 0.3 });
      const figures = displayDice(dice, set).map((die) => {
        const figure = createDieFigure(die, materials, shadows.add(stage.scene));
        stage.scene.add(figure.object);
        return figure;
      });
      const draw = () => {
        if (cancelled || !node.clientWidth || !node.clientHeight) return;
        const layout = layoutTable(node.clientWidth, node.clientHeight, figures.length, scale.current / 100, shape === 'hexagon');
        restingSpots(figures.length, layout).forEach(({ x, y }, i) => {
          figures[i].rest(x, y);
          figures[i].perform({ turn: [-0.12, 0.18, -0.24, 0.09][i % 4] });
        });
        stage.resize(layout.unit);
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
      stage.canvas.dataset.diceCount = String(figures.length);
      redraw.current = draw;
      stage.show();
      observer.observe(node);
      draw();
    }).catch(() => {
      // The numbered buttons underneath remain usable without WebGL.
      dispose?.();
      dispose = undefined;
      if (!cancelled) redraw.current = null;
    });
    return () => {
      cancelled = true;
      redraw.current = null;
      dispose?.();
    };
  }, [dice, set, shape]);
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
    size: settings.size / 100,
    set,
    effects,
    onLand,
    onGrab,
    onReroll,
  });
  return <div className="throw" ref={scene} data-gems={set === 'gems'} />;
}
