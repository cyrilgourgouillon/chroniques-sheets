import { useId, type SVGProps } from 'react';
import {
  HEXAGON, LIT_FACETS, LOGO_COLORS, STAR, STAR_SCALE,
} from '@chroniques/common';

interface LogoProps extends SVGProps<SVGSVGElement> {
  /** Too small for its facets: the star is larger, and of a single white. */
  isTiny?: boolean;
  /** Names the gradient in a file of its own, where nothing else can share it. */
  gradientId?: string;
  /** Those of the application. A theme does not change them. */
  colors?: Record<keyof typeof LOGO_COLORS, string>;
}

/** The star of inspiration on the hexagon of a d20. `npm run icons` draws the icons of the app from it. */
export default function Logo({
  isTiny = false, gradientId, colors = LOGO_COLORS, ...props
}: LogoProps) {
  const ownId = useId();
  const id = gradientId ?? ownId;
  const scale = isTiny ? STAR_SCALE * 1.16 : STAR_SCALE;
  return (
    <svg viewBox="0 0 32 32" aria-hidden="true" focusable="false" {...props}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={colors.from} />
          <stop offset="1" stopColor={colors.to} />
        </linearGradient>
      </defs>
      <path d={HEXAGON} fill={`url(#${id})`} stroke={`url(#${id})`} strokeWidth="1.6" strokeLinejoin="round" />
      <g transform={`translate(16 16) scale(${scale}) translate(-24 -24)`}>
        <path d={STAR} fill={isTiny ? colors.light : colors.shade} />
        {!isTiny && <path d={LIT_FACETS} fill={colors.light} />}
      </g>
    </svg>
  );
}
