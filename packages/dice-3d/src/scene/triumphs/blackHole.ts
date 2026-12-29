import { between, TAU } from '../criticalEffect';
import { paintDisc, paintTexture } from '../textures';
import { paintSpot } from './props';
import type { Pose, Span, Theatre } from './theatre';

/** What goes round a black hole before falling in. `toneAt` gives its colour, from 0 at the edge to 1 close to it. */
export const paintDisk = (toneAt: (heat: number) => string) => paintTexture(512, (context, radius) => {
  const pen = context;
  pen.lineCap = 'round';
  pen.globalCompositeOperation = 'lighter';
  for (let streak = 0; streak < 620; streak += 1) {
    const away = 0.47 + 0.5 * Math.random() ** 1.7;
    const [first, long] = [between(0, TAU), between(0.2, 1.5)];
    const heat = 1 - (away - 0.47) / 0.5;
    pen.strokeStyle = `rgb(${toneAt(heat)} / ${(0.05 + 0.24 * heat ** 1.4).toFixed(3)})`;
    pen.lineWidth = radius * between(0.004, 0.02);
    pen.beginPath();
    pen.arc(0, 0, away * radius, first, first + long);
    pen.stroke();
  }
});

interface Hole {
  disk: ReturnType<typeof paintDisk>;
  /** Around it, as red, green and blue. */
  light: string;
  /** How high it hangs, and where that seems to be from above. */
  z: number;
  placeAt?: (span: Span) => Pose;
  sizeAt: (seconds: number, span: Span) => number;
  glowAt: (seconds: number) => number;
  turnAt: (seconds: number) => number;
  opacityAt?: (seconds: number) => number;
  /** From what is drawn under it to what is drawn over it. */
  order?: number;
  tilt?: number;
}

/** A hole in the sky: its disk of light, the far side of which its weight folds over it, and the near side in front. */
export function addBlackHole({ sheet }: Theatre, {
  disk, light, z, placeAt = () => ({}), sizeAt, glowAt, turnAt, opacityAt = () => 1, order = 2, tilt = -0.2,
}: Hole) {
  const place = (seconds: number, span: Span, share: number) => ({ ...placeAt(span), width: Math.max(0, sizeAt(seconds, span)) * share });
  sheet({
    map: paintSpot(light, 0.16), additive: true, order, z,
  }, (seconds, span) => ({ ...place(seconds, span, 4), opacity: 0.5 * glowAt(seconds) }));
  sheet({
    map: disk, additive: true, order: order + 1, z,
  }, (seconds, span) => ({ ...place(seconds, span, 2.05), turn: turnAt(seconds), opacity: 0.95 * opacityAt(seconds) }));
  sheet({
    map: paintDisc(256, [[0, '#000'], [0.93, '#000'], [1, 'rgb(0 0 0 / 0)']]), order: order + 2, z: z + 0.01,
  }, (seconds, span) => ({ ...place(seconds, span, 1), opacity: opacityAt(seconds) }));
  sheet({
    map: paintDisc(256, [[0.86, 'rgb(255 236 200 / 0)'], [0.94, 'rgb(255 244 220)'], [1, 'rgb(255 190 110 / 0)']]), additive: true, order: order + 3, z: z + 0.02,
  }, (seconds, span) => ({ ...place(seconds, span, 1.06), opacity: 0.9 * opacityAt(seconds) }));
  for (const [wide, high] of [[2.9, 0.34], [2.3, 0.16]] as const) {
    sheet({
      map: disk, additive: true, order: order + 4, z: z + 0.03,
    }, (seconds, span) => {
      const { width: size, ...where } = place(seconds, span, 1);
      return {
        ...where, turn: tilt, width: size * wide, height: size * high * (1 + 0.05 * Math.sin(seconds * 17)), opacity: opacityAt(seconds),
      };
    });
  }
}
