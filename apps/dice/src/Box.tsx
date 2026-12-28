import {
  memo, useEffect, useId, useRef, useState, type ReactNode,
} from 'react';
import type { Translate } from './Controls';

export const VELVETS = {
  emerald: { fr: 'Émeraude', en: 'Emerald', color: '#15614e' },
  ruby: { fr: 'Bordeaux', en: 'Burgundy', color: '#84263c' },
  navy: { fr: 'Saphir', en: 'Sapphire', color: '#224c83' },
  purple: { fr: 'Améthyste', en: 'Amethyst', color: '#663977' },
  ochre: { fr: 'Ambre', en: 'Amber', color: '#955023' },
  grey: { fr: 'Graphite', en: 'Graphite', color: '#47474d' },
};
export type Velvet = keyof typeof VELVETS;
export type Shape = 'hexagon' | 'rectangle';
export interface BoxStyle { shape: Shape; velvet: Velvet }

export function Swatch({ shape, velvet }: BoxStyle) {
  const rectangle = shape === 'rectangle';
  return (
    <svg viewBox="0 0 36 28" width="31" height="25" aria-hidden="true">
      <path d={rectangle ? 'M2 3H34V25H2Z' : 'M1 14L9 1H27L35 14L27 27H9Z'} stroke="currentColor" strokeWidth="2" fill={VELVETS[velvet].color} strokeLinejoin="round" />
    </svg>
  );
}

// The texture is part of the lining. Only the transparent dice canvas moves.
const Lining = memo(({ shape, velvet }: BoxStyle) => {
  const id = useId();
  const svg = useRef<SVGSVGElement>(null);
  const [{ width, height }, resize] = useState({ width: 600, height: 400 });
  useEffect(() => {
    const observer = new ResizeObserver(([{ contentRect }]) => {
      // A closed dialog reports a zero-sized preview.
      if (contentRect.width && contentRect.height) resize({ width: contentRect.width, height: contentRect.height });
    });
    if (svg.current) observer.observe(svg.current);
    return () => observer.disconnect();
  }, []);
  const paint = (name: string) => `url(#${id}-${name})`;
  const x = width / 2;
  const y = height / 2;
  const edge = Math.min(width, height) * 0.061;
  const vertices = shape === 'hexagon'
    ? [[-x, 0], [-x / 2, -y], [x / 2, -y], [x, 0], [x / 2, y], [-x / 2, y]]
    : [[-x, -y], [x, -y], [x, y], [-x, y]];
  const points = (depth: number) => vertices.map(([u, v]) => [
    x + u * (1 - (depth * edge) / x),
    y + v * (1 - (depth * edge) / y),
  ]).join(' ');
  const { color } = VELVETS[velvet];
  return (
    <svg ref={svg} className="lining" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-brass`} x1="0" y1="0" x2="0.72" y2="1">
          {['#a26e33', '#ffe5a3', '#a26c34', '#f3c27d', '#75411f', '#f9d49a'].map((shade, i) => <stop key={shade} offset={i / 5} stopColor={shade} />)}
        </linearGradient>
        <linearGradient id={`${id}-rim`} x2=".25" y2="1">
          {['#88472b', '#4e2316', '#38190f', '#6d3824', '#391e15'].map((shade, i) => <stop key={shade} offset={i / 4} stopColor={shade} />)}
        </linearGradient>
        <radialGradient id={`${id}-light`} cx=".42" cy=".34" r=".77">
          <stop stopColor="white" stopOpacity=".08" />
          <stop offset=".55" stopColor="#130010" stopOpacity=".1" />
          <stop offset="1" stopColor="black" stopOpacity=".56" />
        </radialGradient>
        <filter id={`${id}-nap`} colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency=".63 .43" numOctaves="3" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <pattern id={`${id}-cloth`} width="124" height="124" patternUnits="userSpaceOnUse">
          <rect width="124" height="124" filter={paint('nap')} />
        </pattern>
        <radialGradient id={`${id}-pin`} cx=".34" cy=".3" r=".7">
          <stop stopColor="#fff7c1" />
          <stop offset=".5" stopColor="#c08d48" />
          <stop offset="1" stopColor="#4f260d" />
        </radialGradient>
        <filter id={`${id}-shade`}><feGaussianBlur stdDeviation={edge * 0.4} /></filter>
        <clipPath id={`${id}-well`}><polygon points={points(1.28)} /></clipPath>
      </defs>
      <g strokeLinejoin="round">
        <polygon points={points(0.23)} stroke="#24140d" strokeWidth={edge * 0.44} fill="#26120d" />
        <polygon points={points(0.29)} stroke={paint('rim')} strokeWidth={edge * 0.46} fill={paint('rim')} />
        <polygon points={points(0.18)} stroke={paint('brass')} strokeWidth={edge * 0.065} fill="none" />
        <polygon points={points(0.42)} stroke="#e6b275" strokeWidth={edge * 0.035} strokeDasharray={`${edge * 0.16} ${edge * 0.12}`} fill="none" opacity=".75" />
        <polygon points={points(0.68)} stroke={paint('brass')} strokeWidth={edge * 0.085} fill="#170c07" />
        <polygon points={points(0.8)} stroke="#0009" strokeWidth={2} fill={color} />
        <polygon points={points(0.8)} fill={paint('light')} />
        <polygon points={points(1.22)} stroke="#0008" strokeWidth={edge * 0.11} fill={color} />
        <polygon points={points(1.23)} fill={paint('light')} />
        <g clipPath={paint('well')} fill="none" stroke="#000">
          <polygon filter={paint('shade')} points={points(1.18)} strokeWidth={edge * 1.04} opacity=".49" />
          <polygon filter={paint('shade')} points={points(1.18)} strokeWidth={edge * 2.7} opacity=".12" />
        </g>
        <polygon points={points(0.16)} fill={paint('cloth')} opacity=".44" style={{ mixBlendMode: 'overlay' }} />
        {vertices.map(([u, v]) => (
          <circle key={`${u}:${v}`} cx={x + u * (1 - (0.43 * edge) / x)} cy={y + v * (1 - (0.43 * edge) / y)} r={edge * 0.18} fill={paint('pin')} stroke="#34190e" />
        ))}
        {[1, -1].map((sign) => (
          <g key={sign} transform={`translate(${x} ${y + sign * (y - edge * 0.42)}) scale(${edge / 24})`}>
            <path d="M-51 0L-14 -2L0 -9L14 -2L51 0L14 2L0 9L-14 2Z" fill={paint('brass')} stroke="#46210f" />
            <path d="M-7 0L0 -4L7 0L0 4Z" fill={color} stroke="#502a0d" />
          </g>
        ))}
      </g>
    </svg>
  );
});

export function Box({ shape, velvet, children }: BoxStyle & { children?: ReactNode }) {
  return (
    <div className="box" data-shape={shape} data-velvet={velvet}>
      <Lining shape={shape} velvet={velvet} />
      <div className="well">{children}</div>
    </div>
  );
}

interface PickerProps extends BoxStyle {
  t: Translate;
  change: (settings: BoxStyle) => void;
}

export function Picker({
  shape, velvet, t, change,
}: PickerProps) {
  return (
    <div className="picker">
      <div className="mini"><Box shape={shape} velvet={velvet} /></div>
      <h3>{t('Forme', 'Shape')}</h3>
      <div className="shapes">
        {(['hexagon', 'rectangle'] as const).map((item) => (
          <button type="button" key={item} aria-pressed={shape === item} onClick={() => change({ shape: item, velvet })}>
            <Swatch shape={item} velvet={velvet} />
            {item === 'hexagon' ? t('Hexagone', 'Hexagon') : 'Rectangle'}
          </button>
        ))}
      </div>
      <h3>{t('Velours', 'Velvet')}</h3>
      <div className="colors">
        {(Object.keys(VELVETS) as Velvet[]).map((key) => (
          <button type="button" key={key} aria-pressed={key === velvet} onClick={() => change({ shape, velvet: key })}>
            <i style={{ backgroundColor: VELVETS[key].color }} />
            {t(VELVETS[key].fr, VELVETS[key].en)}
          </button>
        ))}
      </div>
    </div>
  );
}
